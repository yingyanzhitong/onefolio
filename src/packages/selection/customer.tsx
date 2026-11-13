import { imageUrl } from "../../domain/image-url";
import { useRef, useState } from "react";
import { Button, Image, Input, Text, Textarea, View } from "@tarojs/components";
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
  });
  const [selected, setSelected] = useState<string[]>([]),
    [editing, setEditing] = useState<Photo | null>(null),
    [note, setNote] = useState(""),
    [labels, setLabels] = useState<string[]>([]),
    [saving, setSaving] = useState(false);
  function persist() {
    Taro.setStorageSync(
      "onefolio.selection.draft." + key.current,
      draft.current,
    );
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
      const next = await api<CustomerProject>(
        `/v1/public/selections/${key.current}?page=${reset ? 1 : (project?.page || 0) + 1}&type=${nextType === 1 ? 0 : nextType}`,
        "GET",
        undefined,
        false,
        { "x-selection-access": access.current },
      );
      setProject(next);
      setLocked(false);
      setPhotos((previous) =>
        reset ? next.items : [...previous, ...next.items],
      );
      setType(nextType);
      if (!initialized.current || next.status !== 2) {
        const saved = Taro.getStorageSync(
          "onefolio.selection.draft." + key.current,
        ) as Draft;
        draft.current =
          next.status === 2 && saved?.expiresAt > Date.now()
            ? saved
            : {
                ids: next.selectedIds,
                notes: {},
                labels: {},
                requestKey: "",
                expiresAt: Date.now() + 7 * 86400000,
              };
        initialized.current = true;
        setSelected([...draft.current.ids]);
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
      Taro.setStorageSync("onefolio.selection.access." + key.current, {
        token: result.accessToken,
        expiresAt: result.expiresAt,
      });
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
    if (project?.status !== 2) return;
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
    if (!editing) return;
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
      ids: [],
      notes: {},
      labels: {},
      requestKey: "",
      expiresAt: Date.now() + 7 * 86400000,
    };
    persist();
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
      const file = await Taro.downloadFile({ url: photo.url });
      if (file.statusCode !== 200) throw new Error("照片下载失败，请刷新重试");
      await Taro.saveImageToPhotosAlbum({ filePath: file.tempFilePath });
      void Taro.showToast({ title: "照片已保存" });
    } catch (failure) {
      profileFailure(failure);
    }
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
                    精修交付网盘{" "}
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
                      <Image
                        src={imageUrl(photo.url, 600)}
                        mode="aspectFill"
                        lazyLoad
                        showMenuByLongpress={false}
                        onClick={() =>
                          void Taro.previewImage({
                            current: photo.url,
                            urls: photos.map((item) => item.url),
                            showmenu: false,
                          })
                        }
                      />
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
    </View>
  );
}
