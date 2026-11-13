import { useRef, useState } from "react";
import {
  Button,
  Input,
  Picker,
  Switch,
  Text,
  Textarea,
  View,
} from "@tarojs/components";
import Taro, { useLoad } from "@tarojs/taro";
import { api } from "../../services/api";
import { profileFailure } from "../../services/profile";
import { getProject } from "./model";
import "./selection.scss";
interface Form {
  name: string;
  optionalTotal: string;
  addPhotoAmount: string;
  password: string;
  passwordRequired: boolean;
  remarks: string;
  noteEnabled: boolean;
  labelEnabled: boolean;
  labels: string;
  allowDownloadDp: number;
  allowDownloadJx: boolean;
  netDiskUrl: string;
  extractedCode: string;
}
export default function SelectionEdit() {
  const id = useRef("");
  const [form, setForm] = useState<Form>({
    name: "",
    optionalTotal: "0",
    addPhotoAmount: "0",
    password: "",
    passwordRequired: false,
    remarks: "",
    noteEnabled: true,
    labelEnabled: false,
    labels: "",
    allowDownloadDp: 0,
    allowDownloadJx: true,
    netDiskUrl: "",
    extractedCode: "",
  });
  const [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const busy = useRef(false);
  async function load() {
    setLoading(true);
    setError("");
    try {
      const project = await getProject(id.current);
      setForm({
        name: project.name,
        optionalTotal: String(project.optionalTotal),
        addPhotoAmount: String(project.addPhotoAmount),
        password: project.password || "",
        passwordRequired: project.passwordRequired,
        remarks: project.remarks,
        noteEnabled: project.noteEnabled,
        labelEnabled: project.labelEnabled,
        labels: project.labels.join(";"),
        allowDownloadDp: project.allowDownloadDp,
        allowDownloadJx: Boolean(project.allowDownloadJx),
        netDiskUrl: project.netDiskUrl || "",
        extractedCode: project.extractedCode || "",
      });
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useLoad((query) => {
    id.current = query.id || "";
    if (id.current) void load();
  });
  function field<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }
  async function save() {
    if (busy.current || loading || error) return;
    busy.current = true;
    setSaving(true);
    try {
      if (!form.name.trim()) throw new Error("请填写项目名称");
      if (
        !/^\d+$/.test(form.optionalTotal) ||
        !/^\d+(\.\d{1,2})?$/.test(form.addPhotoAmount)
      )
        throw new Error("请填写有效的张数和金额，金额最多两位小数");
      const labels = form.labels
        .split(/[;；\n]/)
        .map((value) => value.trim())
        .filter(Boolean);
      if (
        labels.length > 5 ||
        new Set(labels).size !== labels.length ||
        labels.some((value) => value.length > 20)
      )
        throw new Error("最多设置5个不重复的标记，每个20字以内");
      const result = await api<{ id: string }>(
        `/v1/me/selections${id.current ? `/${id.current}` : ""}`,
        id.current ? "PATCH" : "POST",
        {
          name: form.name.trim(),
          optionalTotal: Number(form.optionalTotal),
          addPhotoAmount: Number(form.addPhotoAmount),
          passwordAccessSwitch: form.passwordRequired ? 0 : 1,
          password: form.password.trim(),
          remarks: form.remarks,
          noteSwitch: Number(form.noteEnabled),
          labelSwitch: Number(form.labelEnabled),
          labelContent: labels.join(";"),
          allowDownloadDp: form.allowDownloadDp,
          allowDownloadJx: Number(form.allowDownloadJx),
          netDiskUrl: form.netDiskUrl.trim(),
          extractedCode: form.extractedCode.trim(),
        },
      );
      if (id.current) await Taro.navigateBack();
      else
        await Taro.redirectTo({
          url: `/packages/selection/detail?id=${result.id}`,
        });
    } catch (failure) {
      profileFailure(failure);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return (
    <View className="selection-page">
      <View className="selection-heading">
        {id.current ? "项目设置" : "新建选片项目"}
      </View>
      {error ? (
        <View className="selection-card">
          <Text>{error}</Text>
          <Button onClick={() => void load()}>重试</Button>
        </View>
      ) : loading ? (
        <View>正在加载…</View>
      ) : (
        <>
          <View className="selection-card">
            <View className="selection-field">
              项目名称
              <Input
                maxlength={100}
                value={form.name}
                placeholder="例如 小林婚礼纪实"
                onInput={(event) => field("name", event.detail.value)}
              />
            </View>
            <View className="selection-field">
              可选张数（0表示不限）
              <Input
                type="number"
                value={form.optionalTotal}
                onInput={(event) => field("optionalTotal", event.detail.value)}
              />
            </View>
            <View className="selection-field">
              加片金额（元/张）
              <Input
                type="digit"
                value={form.addPhotoAmount}
                onInput={(event) => field("addPhotoAmount", event.detail.value)}
              />
            </View>
            <View className="selection-field selection-row">
              <Text>密码访问</Text>
              <Switch
                checked={form.passwordRequired}
                color="#4879f3"
                onChange={(event) =>
                  field("passwordRequired", event.detail.value)
                }
              />
            </View>
            {form.passwordRequired && (
              <View className="selection-field">
                访问密码
                <Input
                  maxlength={18}
                  value={form.password}
                  onInput={(event) => field("password", event.detail.value)}
                />
              </View>
            )}
            <View className="selection-field">
              选片说明
              <Textarea
                maxlength={2000}
                value={form.remarks}
                onInput={(event) => field("remarks", event.detail.value)}
              />
            </View>
          </View>
          <View className="selection-card">
            <View className="selection-field selection-row">
              <Text>允许照片备注</Text>
              <Switch
                checked={form.noteEnabled}
                onChange={(event) => field("noteEnabled", event.detail.value)}
              />
            </View>
            <View className="selection-field selection-row">
              <Text>允许照片标记</Text>
              <Switch
                checked={form.labelEnabled}
                onChange={(event) => field("labelEnabled", event.detail.value)}
              />
            </View>
            {form.labelEnabled && (
              <View className="selection-field">
                可用标记（用分号隔开，最多5个）
                <Input
                  value={form.labels}
                  placeholder="精修;调亮;去杂物"
                  onInput={(event) => field("labels", event.detail.value)}
                />
              </View>
            )}
          </View>
          <View className="selection-card">
            <View className="selection-field selection-row">
              <Text>底片下载权限</Text>
              <Picker
                mode="selector"
                range={["禁止下载", "全部底片", "仅已选底片"]}
                value={form.allowDownloadDp}
                onChange={(event) =>
                  field("allowDownloadDp", Number(event.detail.value))
                }
              >
                <Text>
                  {["禁止下载", "全部底片", "仅已选底片"][form.allowDownloadDp]}{" "}
                  ›
                </Text>
              </Picker>
            </View>
            <View className="selection-field selection-row">
              <Text>允许下载精修照片</Text>
              <Switch
                checked={form.allowDownloadJx}
                onChange={(event) =>
                  field("allowDownloadJx", event.detail.value)
                }
              />
            </View>
            <View className="selection-field">
              精修交付网盘链接
              <Input
                value={form.netDiskUrl}
                placeholder="https://"
                onInput={(event) => field("netDiskUrl", event.detail.value)}
              />
            </View>
            <View className="selection-field">
              网盘提取码
              <Input
                maxlength={30}
                value={form.extractedCode}
                onInput={(event) => field("extractedCode", event.detail.value)}
              />
            </View>
          </View>
          <Button
            className="selection-primary"
            loading={saving}
            disabled={saving}
            onClick={() => void save()}
          >
            保存项目
          </Button>
        </>
      )}
    </View>
  );
}
