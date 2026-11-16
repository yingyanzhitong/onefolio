import { useEffect, useRef, useState } from "react";
import {
  Button,
  Image,
  Input,
  Picker,
  Switch,
  Text,
  View,
} from "@tarojs/components";
import Taro from "@tarojs/taro";
import {useRefreshOnShow} from "../../services/use-refresh-on-show";
import { api, ApiRequestError, session } from "../../services/api";
import { imageUrl } from "../../domain/image-url";
import { addMembershipMonths } from "../../domain/membership-period";
import "./tools.scss";
import "./accounts.scss";

interface ManagedAccount {
  id: string;
  name: string;
  avatarUrl?: string;
  role: "user" | "admin";
  status: string;
  plan: string;
  memberStatus: number;
  membershipActive: boolean;
  expiresAt: number | null;
  quotaBytes: number;
  usedBytes: number;
  reservedBytes: number;
  version: number;
  createdAt: number;
}
interface AccountPage {
  items: ManagedAccount[];
  total: number;
  page: number;
  pageSize: number;
}
const plans = ["basic", "advanced", "professional", "team"];
const planNames = ["初级版", "高级版", "专业版", "团队版"];
const GB = 1024 ** 3;
const date = (seconds: number) =>
  new Date(seconds * 1000 + 8 * 3600000).toISOString().slice(0, 10);
function space(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${Number((bytes / 1024).toFixed(2))} KB`;
  if (bytes < GB) return `${Number((bytes / 1024 ** 2).toFixed(2))} MB`;
  return `${Number((bytes / GB).toFixed(3))} GB`;
}

function AccountAvatar({ src }: { src?: string }) {
  const [failedSource, setFailedSource] = useState("");
  return (
    <Image
      className="account-avatar"
      mode="aspectFill"
      ariaLabel="账号头像"
      src={
        src && src !== failedSource
          ? imageUrl(src, 128)
          : "/static/reference/default-avatar.png"
      }
      onError={() => setFailedSource(src || "")}
    />
  );
}

export default function Accounts() {
  const [result, setResult] = useState<AccountPage | null>(null);
  const [keyword, setKeyword] = useState("");
  const query = useRef("");
  const [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [editing, setEditing] = useState<ManagedAccount | null>(null);
  const [planIndex, setPlanIndex] = useState(0),
    [quota, setQuota] = useState("");
  const [permanent, setPermanent] = useState(true),
    [expiry, setExpiry] = useState("");
  const [expiryChanged, setExpiryChanged] = useState(false);
  const [saving, setSaving] = useState(false),
    [saveError, setSaveError] = useState("");
  const request = useRef(0),
    activeToken = useRef(""),
    busy = useRef(false);
  const submission = useRef<{ key: string; data: string } | null>(null);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );

  async function load(page = 1, search = query.current) {
    const token = session()?.token || "",
      sequence = ++request.current;
    activeToken.current = token;
    query.current = search;
    setLoading(true);
    setError("");
    try {
      const value = await api<AccountPage>(`/v1/admin/accounts?page=${page}${search ? "&keyword=" + encodeURIComponent(search) : ""}`);
      if (sequence === request.current && token === (session()?.token || ""))
        setResult(value);
    } catch (failure) {
      if (sequence === request.current && token === (session()?.token || "")) {
        setError((failure as Error).message);
        setResult(null);
      }
    } finally {
      if (sequence === request.current) setLoading(false);
    }
  }
  useRefreshOnShow([], () => {
    const switched = activeToken.current !== (session()?.token || "");
    if (switched) {
      setResult(null);
      setEditing(null);
      setKeyword("");
      query.current = "";
    }
    if (!busy.current || switched) return load(switched ? 1 : result?.page || 1);
  });
  function search(value = keyword) {
    if (busy.current) return;
    setEditing(null);
    setResult(null);
    void load(1, value.trim());
  }
  function edit(item: ManagedAccount) {
    if (busy.current) return;
    setEditing(item);
    setPlanIndex(0);
    setQuota((item.quotaBytes / GB).toFixed(10).replace(/\.?0+$/, ""));
    setPermanent(item.expiresAt === null);
    setExpiry(
      item.expiresAt
        ? date(item.expiresAt)
        : date(addMembershipMonths(Date.now(), 12) / 1000),
    );
    setExpiryChanged(false);
    setSaveError("");
    submission.current = null;
  }
  async function save() {
    if (!editing || busy.current) return;
    const data: Record<string, unknown> = { expectedVersion: editing.version };
    const quotaBytes = Math.round(Number(quota) * GB);
    if (!quota.trim() || !Number.isSafeInteger(quotaBytes) || quotaBytes <= 0) {
      setSaveError("请输入有效的总配额");
      return;
    }
    if (quotaBytes < editing.usedBytes + editing.reservedBytes) {
      setSaveError("总配额不能小于已用空间与上传预占之和");
      return;
    }
    if (quotaBytes !== editing.quotaBytes) data.quotaBytes = quotaBytes;
    if (planIndex > 0) data.plan = plans[planIndex - 1];
    if (expiryChanged)
      data.expiresAt = permanent
        ? null
        : Math.floor(new Date(`${expiry}T23:59:59+08:00`).getTime() / 1000);
    if (Object.keys(data).length === 1) {
      setSaveError("请修改套餐、有效期或配额后保存");
      return;
    }
    const payload = JSON.stringify(data);
    if (submission.current?.data !== payload)
      submission.current = {
        key: `admin_${Date.now()}_${Math.random().toString(36).slice(2, 14)}`,
        data: payload,
      };
    const token = session()?.token;
    busy.current = true;
    setSaving(true);
    setSaveError("");
    try {
      await api(`/v1/admin/accounts/${editing.id}`, "PATCH", {
        ...data,
        requestKey: submission.current.key,
      });
      if (token !== session()?.token) return;
      setEditing(null);
      void Taro.showToast({ title: "已保存账号权益", icon: "success" });
      await load(result?.page || 1);
    } catch (failure) {
      if (token !== session()?.token) return;
      if (
        failure instanceof ApiRequestError &&
        [401, 403, 409].includes(failure.statusCode)
      ) {
        setEditing(null);
        await load(result?.page || 1);
        void Taro.showToast({ title: failure.message, icon: "none" });
      } else setSaveError((failure as Error).message || "保存失败，请重试");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return (
    <View className="tools-page accounts-page">
      <View className="tools-heading">账号管理</View>
      <View className="accounts-search">
        <Input className="accounts-search-input" placeholder="账号名称 / ID / 手机号" value={keyword} maxlength={100} disabled={saving} confirmType="search" onInput={event => setKeyword(event.detail.value)} onConfirm={event => search(event.detail.value)} />
        {(keyword || query.current) && <Button disabled={saving} onClick={() => {setKeyword(""); search("");}}>清空</Button>}
        <Button className="accounts-search-submit" disabled={saving} loading={loading} onClick={() => search()}>搜索</Button>
      </View>
      <View className="accounts-summary">历史迁移账号使用导入时间排序。</View>
      <View className="accounts-summary">
        {result && !loading ? `${query.current ? "匹配" : "共"} ${result.total} 个注册账号 · ` : ""}按注册时间从新到旧
      </View>
      {loading && <View className="accounts-state">正在加载账号…</View>}
      {error && (
        <View className="accounts-state">
          <Text className="tools-error">{error}</Text>
          <Button onClick={() => void load(result?.page || 1)}>重新加载</Button>
        </View>
      )}
      {!loading && result?.items.length === 0 && (
        <View className="accounts-state">{query.current ? "没有找到匹配的账号" : "暂无注册账号"}</View>
      )}
      {!loading &&
        result?.items.map((item) => (
          <View className="tools-card account-entry" key={item.id}>
            <View className="account-header">
              <AccountAvatar src={item.avatarUrl} />
              <View className="account-identity">
                <View className="tools-row">
                  <View className="tools-title">{item.name}</View>
                  {item.role === "admin" && (
                    <Text className="account-role">管理员</Text>
                  )}
                </View>
                <View className="account-id">{item.id}</View>
              </View>
            </View>
            <View className="account-facts">
              <View>
                VIP套餐{" "}
                <Text>
                  {planNames[plans.indexOf(item.plan)] || item.plan} ·{" "}
                  {item.memberStatus === 0
                    ? "未开通"
                    : item.membershipActive
                      ? "生效中"
                      : "已过期"}
                </Text>
              </View>
              <View>
                会员有效期{" "}
                <Text>
                  {item.expiresAt
                    ? date(item.expiresAt)
                    : item.membershipActive
                      ? "长期有效"
                      : "—"}
                </Text>
              </View>
              <View>
                总配额 <Text>{space(item.quotaBytes)}</Text>
              </View>
              <View>
                已用 / 上传预占{" "}
                <Text>
                  {space(item.usedBytes)} / {space(item.reservedBytes)}
                </Text>
              </View>
              <View>
                注册时间{" "}
                <Text>
                  {new Date(item.createdAt * 1000).toLocaleString("zh-CN", {
                    hour12: false,
                  })}
                </Text>
              </View>
            </View>
            {editing?.id === item.id ? (
              <View className="account-editor">
                <View className="account-field">
                  <Text>分配VIP套餐</Text>
                  <Picker
                    disabled={saving}
                    range={["保持当前套餐", ...planNames]}
                    value={planIndex}
                    onChange={(event) =>
                      setPlanIndex(Number(event.detail.value))
                    }
                  >
                    <View className="account-control">
                      {["保持当前套餐", ...planNames][planIndex]}
                      <Text>选择</Text>
                    </View>
                  </Picker>
                </View>
                <View className="tools-row account-field">
                  <Text>长期有效</Text>
                  <Switch
                    disabled={saving}
                    checked={permanent}
                    color="#4879f3"
                    onChange={(event) => {
                      setPermanent(event.detail.value);
                      setExpiryChanged(true);
                    }}
                  />
                </View>
                {!permanent && (
                  <View className="account-field">
                    <Text>会员到期日</Text>
                    <Picker
                      mode="date"
                      disabled={saving}
                      value={expiry}
                      start={date(Date.now() / 1000)}
                      end="2099-12-31"
                      onChange={(event) => {
                        setExpiry(event.detail.value);
                        setExpiryChanged(true);
                      }}
                    >
                      <View className="account-control">
                        {expiry}
                        <Text>选择</Text>
                      </View>
                    </Picker>
                  </View>
                )}
                <View className="account-field">
                  <Text>总存储配额（GB）</Text>
                  <Input
                    className="account-control"
                    type="digit"
                    value={quota}
                    disabled={saving}
                    maxlength={24}
                    onInput={(event) => setQuota(event.detail.value)}
                  />
                </View>
                <View className="accounts-summary">
                  1 GB = 1024³ 字节。保存时校验已用空间和上传预占。
                </View>
                {saveError && <View className="tools-error">{saveError}</View>}
                <View className="account-editor-actions">
                  <Button disabled={saving} onClick={() => setEditing(null)}>
                    取消
                  </Button>
                  <Button
                    className="tools-primary"
                    loading={saving}
                    disabled={saving}
                    onClick={() => void save()}
                  >
                    保存权益
                  </Button>
                </View>
              </View>
            ) : (
              <Button
                disabled={saving || item.status !== "active"}
                onClick={() => edit(item)}
              >
                {item.status === "active" ? "调整套餐与配额" : "账号注销处理中"}
              </Button>
            )}
          </View>
        ))}
      {result && !loading && (
        <View className="accounts-pagination">
          <Button
            disabled={saving || result.page <= 1}
            onClick={() => {
              setEditing(null);
              void load(result.page - 1);
            }}
          >
            上一页
          </Button>
          <Text>
            {result.page} /{" "}
            {Math.max(1, Math.ceil(result.total / result.pageSize))}
          </Text>
          <Button
            disabled={saving || result.page * result.pageSize >= result.total}
            onClick={() => {
              setEditing(null);
              void load(result.page + 1);
            }}
          >
            下一页
          </Button>
        </View>
      )}
    </View>
  );
}
