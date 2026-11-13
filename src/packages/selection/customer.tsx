import { imageUrl } from "../../domain/image-url";
import { useRef, useState } from "react";
import { Button, Image, Input, Text, Textarea, View, type ITouchEvent } from "@tarojs/components";
import Taro, {
  useLoad,
  useReachBottom,
  useShareAppMessage,
} from "@tarojs/taro";
import { api, ApiRequestError } from "../../services/api";
import { profileFailure } from "../../services/profile";
import { type CustomerProject, type Photo, statusNames } from "./model";
import "./selection.scss";
interface Draft {
  ids: string[];
  notes: Record<string, string>;
  labels: Record<string, string[]>;
  requestKey: string;
  expiresAt: number;
  revision: string;
  round: string;
}
export default function CustomerSelection() {
  const key = useRef(""),
    access = useRef(""),
    busy = useRef(false),
    initialized = useRef(false);
  const [project, setProject] = useState<CustomerProject | null>(null),
    [photos, setPhotos] = useState<Photo[]>([]),
    [type, setType] = useState(0),
    [password, setPassword] = useState(""),
    [locked, setLocked] = useState(false),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const draft = useRef<Draft>({
    ids: [],
    notes: {},
    labels: {},
    requestKey: "",
    expiresAt: 0,
    revision: "",
    round: "",
  });
  const [selected, setSelected] = useState<string[]>([]),
    [editing, setEditing] = useState<Photo | null>(null),
    [note, setNote] = useState(""),
    [labels, setLabels] = useState<string[]>([]),
    [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState<Photo | null>(null), [previewOpen, setPreviewOpen] = useState(false);
  const touchStart = useRef(0);
  const storageWarning = useRef(false);
  function persist() {
    draft.current.expiresAt = Date.now() + 7 * 86400000;
    try {Taro.setStorageSync(
      "onefolio.selection.draft." + key.current,
      draft.current,
    );} catch {
      if (!storageWarning.current) void Taro.showToast({title: "草稿无法保存到本机，请保持页面打开并及时提交", icon: "none"});
      storageWarning.current = true;
    }
    setSelected([...draft.current.ids]);
  }
  async function load(reset = false, nextType = type) {
    if (busy.current || (!reset && !project?.hasMore)) return;
    if (!/^[a-f0-9]{32}$/.test(key.current)) {
      setError("选片链接无效，请联系摄影师重新分享");
      return;
    }
    busy.current = true;
    setLoading(true);
    setError("");
    try {
      const page = reset ? 1 : (project?.page || 0) + 1;
      const next = await api<CustomerProject>(
        `/v1/public/selections/${key.current}${nextType === 1 ? '/photos' : `?page=${page}&type=${nextType}`}`,
        nextType === 1 ? "POST" : "GET",
        nextType === 1 ? {page, ids: draft.current.ids} : undefined,
        false,
        { "x-selection-access": access.current },
      );
      setProject(next);
      setLocked(false);
      setPhotos((previous) =>
        reset ? next.items : [...previous, ...next.items],
      );
      setType(nextType);
      if (!initialized.current || next.status !== 2 || draft.current.round !== next.round) {
        const saved = Taro.getStorageSync(
          "onefolio.selection.draft." + key.current,
        ) as Draft;
        draft.current =
          next.status === 2 && saved?.expiresAt > Date.now() && (saved.round || "") === next.round && Array.isArray(saved.ids)
            && saved.ids.length <= 10000 && saved.ids.every(value => typeof value === "string")
            && saved.notes && saved.labels && Object.values(saved.notes).every(value => typeof value === "string")
            && Object.values(saved.labels).every(value => Array.isArray(value) && value.every(label => typeof label === "string"))
            ? {...saved, revision: next.revision, round: next.round, requestKey: saved.revision === next.revision ? saved.requestKey : ""}
            : {
                ids: next.selectedIds,
                notes: {},
                labels: {},
                requestKey: "",
                expiresAt: Date.now() + 7 * 86400000,
                revision: next.revision,
                round: next.round,
              };
        initialized.current = true;
        setSelected([...draft.current.ids]);
      } else if (draft.current.revision !== next.revision) {
        draft.current.revision = next.revision;
        draft.current.requestKey = "";
      }
    } catch (failure) {
      if (
        failure instanceof ApiRequestError &&
        ["SELECTION_PASSWORD_REQUIRED", "SELECTION_PASSWORD_INVALID"].includes(
          failure.errorCode || "",
        )
      )
        setLocked(true);
      else setError((failure as Error).message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }
  useLoad((query) => {
    key.current = decodeURIComponent(query.scene || query.shareKey || "");
    const ticket = Taro.getStorageSync(
      "onefolio.selection.access." + key.current,
    ) as { token: string; expiresAt: number };
    if (ticket?.expiresAt > Date.now() / 1000) access.current = ticket.token;
    void load(true);
  });
  useReachBottom(() => {
    void load();
  });
  useShareAppMessage(() => ({
    title: project?.name || "在线选片",
    path: `/packages/selection/customer?scene=${key.current}`,
  }));
  async function unlock() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      const result = await api<{ accessToken: string; expiresAt: number }>(
        `/v1/public/selections/${key.current}/unlock`,
        "POST",
        { password },
        false,
      );
      access.current = result.accessToken;
      try {Taro.setStorageSync("onefolio.selection.access." + key.current, {
        token: result.accessToken,
        expiresAt: result.expiresAt,
      });} catch { /* 本次仍使用内存中的访问凭证。 */ }
      busy.current = false;
      await load(true);
    } catch (failure) {
      profileFailure(failure);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }
  function toggle(id: string) {
    if (project?.status !== 2 || saving || type === 2) return;
    draft.current.requestKey = "";
    draft.current.ids = draft.current.ids.includes(id)
      ? draft.current.ids.filter((value) => value !== id)
      : [...draft.current.ids, id];
    delete draft.current.notes[id];
    delete draft.current.labels[id];
    persist();
  }
  function edit(photo: Photo) {
    setEditing(photo);
    setNote(draft.current.notes[photo.id] ?? photo.note);
    setLabels(draft.current.labels[photo.id] ?? photo.labels);
  }
  function saveNote() {
    if (!editing || project?.status !== 2 || saving) return;
    draft.current.notes[editing.id] = note;
    draft.current.labels[editing.id] = labels;
    draft.current.requestKey = "";
    persist();
    setEditing(null);
  }
  const extra = project?.optionalTotal
    ? Math.max(0, selected.length - project.optionalTotal)
    : 0;
  const amount = Math.round(extra * (project?.addPhotoAmount || 0) * 100) / 100;
  async function clearSelection() {
    const answer = await Taro.showModal({
      title: "清空已选照片",
      content: "清空本机草稿中的照片、备注和标记？",
    });
    if (!answer.confirm) return;
    draft.current = {
      ...draft.current,
      ids: [],
      notes: {},
      labels: {},
      requestKey: "",
      expiresAt: Date.now() + 7 * 86400000,
    };
    persist();
    if (type === 1) void load(true, 1);
  }
  async function submit() {
    if (busy.current || !project || !selected.length) return;
    busy.current = true;
    setSaving(true);
    try {
      const answer = await Taro.showModal({
        title: "确认提交选片",
        content: `共选择${selected.length}张${extra ? `，加选${extra}张，加片金额¥${amount}（请与摄影师核对）` : ""}。提交后将进入精修阶段，修改需联系摄影师。`,
        confirmText: "确认提交",
      });
      if (!answer.confirm) return;
      draft.current.requestKey ||= `${Date.now()}-${Math.random().toString(36).slice(2)}-selection`;
      persist();
      const data = draft.current;
      const notes = project.noteEnabled
        ? Object.fromEntries(
            data.ids
              .filter((id) =>
                Object.prototype.hasOwnProperty.call(data.notes, id),
              )
              .map((id) => [id, data.notes[id]]),
          )
        : {};
      const labels = project.labelEnabled
        ? Object.fromEntries(
            data.ids
              .filter((id) =>
                Object.prototype.hasOwnProperty.call(data.labels, id),
              )
              .map((id) => [id, data.labels[id]]),
          )
        : {};
      await api(
        `/v1/public/selections/${key.current}/submit`,
        "POST",
        {
          requestKey: data.requestKey,
          selectedIds: data.ids,
          notes,
          labels,
          acknowledgeExtra: true,
          revision: data.revision,
        },
        false,
        { "x-selection-access": access.current },
      );
      Taro.removeStorageSync("onefolio.selection.draft." + key.current);
      busy.current = false;
      await load(true);
      void Taro.showToast({ title: "选片已提交" });
    } catch (failure) {
      profileFailure(failure);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  async function savePhoto(photo: Photo) {
    if (
      !project ||
      (type === 2
        ? !project.allowDownloadJx
        : project.allowDownloadDp === 0 ||
          (project.allowDownloadDp === 2 && !photo.selected))
    )
      return;
    try {
      const permission = await api<{url: string}>(`/v1/public/selections/${key.current}/download`, "POST", {id: photo.id}, false, {"x-selection-access": access.current});
      const file = await Taro.downloadFile({ url: permission.url });
      if (file.statusCode !== 200) throw new Error("照片下载失败，请刷新重试");
      await Taro.saveImageToPhotosAlbum({ filePath: file.tempFilePath });
      void Taro.showToast({ title: "照片已保存" });
    } catch (failure) {
      profileFailure(failure);
    }
  }
  function navigatePreview(direction: number) {
    const next = photos[photos.findIndex(photo => photo.id === viewing?.id) + direction];
    if (next) setViewing(next);
  }
  function watermark(count: number) {
    const mark = project?.watermark;
    return mark && <View className="selection-watermark" style={{opacity: mark.opacity, fontSize: (10 + mark.size / 3) * 2 + "rpx"}}>
      {Array.from({length: count}, (_, index) => mark.type === 2
        ? <Image key={index} src={mark.content} mode="aspectFit" /> : <Text key={index}>{mark.content}</Text>)}
    </View>;
  }
  return (
    <View className="selection-page selection-customer">
      {locked ? (
        <View className="selection-card">
          <View className="selection-heading">密码访问</View>
          <View className="selection-muted">请输入摄影师提供的选片密码。</View>
          <Input
            password
            value={password}
            placeholder="选片密码"
            onInput={(event) => setPassword(event.detail.value)}
          />
          <Button
            className="selection-primary"
            loading={loading}
            onClick={() => void unlock()}
          >
            进入选片
          </Button>
        </View>
      ) : (
        <>
          {project && (
            <>
              <View className="selection-heading">{project.name}</View>
              <View className="selection-status">
                {statusNames[project.status]}
              </View>
              <View className="selection-muted">
                {project.remarks || "轻点选择，点击照片可放大预览。"}
              </View>
              <View className="selection-muted">
                共{project.originalTotal}张底片 · 可选
                {project.optionalTotal || "不限"}张 · 加片¥
                {project.addPhotoAmount}/张
              </View>
              {!project.screenshotAllowed && <View className="selection-muted">图片仅供选片，请勿截图或传播。</View>}
              <View className="selection-tags">
                {[
                  [0, "全部底片"],
                  [1, "已选照片"],
                  ...(project.status >= 4 ? [[2, "精修照片"]] : []),
                ].map(([value, title]) => (
                  <Text
                    key={value}
                    className={type === value ? "is-active" : ""}
                    onClick={() => void load(true, Number(value))}
                  >
                    {title}
                  </Text>
                ))}
              </View>
              {project.downloadUrl && (
                <View className="selection-card">
                  <View>
                    底片交付网盘{" "}
                    {project.extractedCode
                      ? `· 提取码 ${project.extractedCode}`
                      : ""}
                  </View>
                  <Button
                    onClick={() =>
                      void Taro.setClipboardData({
                        data:
                          project.downloadUrl +
                          (project.extractedCode
                            ? `\n提取码 ${project.extractedCode}`
                            : ""),
                      })
                    }
                  >
                    复制下载链接
                  </Button>
                </View>
              )}
              <View className="selection-grid">
                {photos
                  .filter((photo) => type !== 1 || selected.includes(photo.id))
                  .map((photo) => (
                    <View
                      className={`selection-photo ${selected.includes(photo.id) ? "is-selected" : ""}`}
                      key={photo.id}
                    >
                      <View className="selection-image-wrap">
                      <Image
                        src={imageUrl(photo.url, 600)}
                        mode="aspectFill"
                        lazyLoad
                        showMenuByLongpress={false}
                        onClick={() => {setViewing(photo); setPreviewOpen(true);}}
                      />
                      {watermark(6)}
                      </View>
                      <View>{photo.name}</View>
                      {project.status === 2 && type !== 2 && (
                        <Button onClick={() => toggle(photo.id)}>
                          {selected.includes(photo.id)
                            ? "✓ 已选 · 取消"
                            : "选择这张"}
                        </Button>
                      )}
                      {project.status === 2 &&
                        selected.includes(photo.id) &&
                        (project.noteEnabled || project.labelEnabled) && (
                          <Button onClick={() => edit(photo)}>
                            备注 / 标记
                          </Button>
                        )}
                      {photo.note && project.status !== 2 && (
                        <View>{photo.note}</View>
                      )}
                      {(
                        type === 2
                          ? project.allowDownloadJx
                          : project.allowDownloadDp === 1 ||
                            (project.allowDownloadDp === 2 && photo.selected)
                      ) ? (
                        <Button onClick={() => void savePhoto(photo)}>
                          保存照片
                        </Button>
                      ) : null}
                    </View>
                  ))}
              </View>
              {!photos.length && (
                <View className="selection-card">当前暂无照片</View>
              )}
              {project.hasMore && (
                <Button loading={loading} onClick={() => void load()}>
                  加载更多照片
                </Button>
              )}
              {project.status === 2 ? (
                <View className="selection-footer">
                  <View className="selection-row">
                    <Text>
                      已选 {selected.length} 张
                      {extra ? ` · 加选${extra}张 ¥${amount}` : ""}
                    </Text>
                    <Button
                      size="mini"
                      disabled={saving}
                      onClick={() => void clearSelection()}
                    >
                      清空已选
                    </Button>
                  </View>
                  <Button
                    className="selection-primary"
                    disabled={saving || !selected.length}
                    loading={saving}
                    onClick={() => void submit()}
                  >
                    提交选片结果
                  </Button>
                </View>
              ) : (
                <View className="selection-card">
                  已提交 {project.selectedIds.length}{" "}
                  张，选片结果已同步给摄影师。
                </View>
              )}
            </>
          )}
          {editing && (
            <View className="selection-edit-overlay">
              <View className="selection-card">
                <View className="selection-title">{editing.name}</View>
                {project?.noteEnabled && (
                  <Textarea
                    maxlength={500}
                    value={note}
                    placeholder="填写精修备注"
                    onInput={(event) => setNote(event.detail.value)}
                  />
                )}
                {project?.labelEnabled && (
                  <View className="selection-tags">
                    {project.labels.map((label) => (
                      <Text
                        key={label}
                        className={labels.includes(label) ? "is-active" : ""}
                        onClick={() =>
                          setLabels((previous) =>
                            previous.includes(label)
                              ? previous.filter((value) => value !== label)
                              : [...previous, label],
                          )
                        }
                      >
                        {label}
                      </Text>
                    ))}
                  </View>
                )}
                <Button onClick={saveNote}>保存备注和标记</Button>
                <Button onClick={() => setEditing(null)}>取消</Button>
              </View>
            </View>
          )}
          {error && (
            <View className="selection-card">
              <Text>{error}</Text>
              <Button onClick={() => void load(true)}>重新加载</Button>
            </View>
          )}
          {loading && <View className="selection-muted">正在加载…</View>}
        </>
      )}
      <View className={`selection-viewer ${previewOpen ? "is-open" : ""}`} aria-hidden={!previewOpen} catchMove onClick={() => setPreviewOpen(false)}
        onTouchStart={event => {touchStart.current = (event as ITouchEvent).touches[0]?.clientX || 0;}}
        onTouchEnd={event => {const delta = ((event as ITouchEvent).changedTouches[0]?.clientX || 0) - touchStart.current; if(Math.abs(delta) > 40) navigatePreview(delta > 0 ? -1 : 1);}}>
        <View className="selection-viewer-content" onClick={event => event.stopPropagation()}>
          <View className="selection-image-wrap">
            <Image src={viewing?.url || ""} mode="aspectFit" showMenuByLongpress={false} />
            {watermark(9)}
          </View>
          <View>{viewing?.name}</View>
          <View className="selection-row">
            <Button disabled={photos[0]?.id === viewing?.id} onClick={() => navigatePreview(-1)}>上一张</Button>
            <Button disabled={photos[photos.length - 1]?.id === viewing?.id} onClick={() => navigatePreview(1)}>下一张</Button>
          </View>
          {project?.status === 2 && type !== 2 && viewing && <Button disabled={saving} onClick={() => toggle(viewing.id)}>{selected.includes(viewing.id) ? "取消选择" : "选择照片"}</Button>}
          <Button onClick={() => setPreviewOpen(false)}>关闭预览</Button>
        </View>
      </View>
    </View>
  );
}
