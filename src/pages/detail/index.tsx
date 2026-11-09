import {useState} from "react";
import Taro, {useLoad, useRouter} from "@tarojs/taro";
import PageState from "../../components/PageState";

export default function LegacyDetail() {
  const {params} = useRouter();
  const [error, setError] = useState("");
  function open() {
    const destination = params.kind === "service" ? "/packages/services/detail" : "/packages/works/detail";
    const query = ["id", "workId", "home", "userId", "scene", "isShare", "ownerPreview"].filter(key => params[key] !== undefined)
      .map(key => `${key}=${encodeURIComponent(params[key]!)}`).join("&");
    void Taro.redirectTo({url: `${destination}?${query}`}).catch(() => setError("页面打开失败，请重试"));
  }
  useLoad(open);
  return <PageState error={error} retry={open} />;
}
