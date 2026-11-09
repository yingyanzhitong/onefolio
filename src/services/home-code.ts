import {useEffect, useState} from "react";
import Taro from "@tarojs/taro";
import {api} from "./api";

export function useHomeCode(homeId: string | undefined) {
  const [code, setCode] = useState({homeId: "", image: "", error: ""});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!homeId) return;
    let current = true, file = "";
    setCode({homeId, image: "", error: ""});
    void api<{imageBase64: string; contentType: string}>("/v1/me/home-code").then(async value => {
      if (!current) return;
      file = `${Taro.env.USER_DATA_PATH}/home-card-${Date.now()}.${value.contentType === "image/png" ? "png" : "jpg"}`;
      await new Promise<void>((resolve, reject) => Taro.getFileSystemManager().writeFile({filePath: file, data: value.imageBase64, encoding: "base64", success: () => resolve(), fail: reject}));
      if (current) setCode({homeId, image: file, error: ""});
      else Taro.getFileSystemManager().unlink({filePath: file});
    }).catch(() => {if (current) setCode({homeId, image: "", error: "小程序码加载失败，点击重试"});});
    return () => {current = false; if (file) Taro.getFileSystemManager().unlink({filePath: file});};
  }, [homeId, attempt]);
  return {image: code.homeId === homeId ? code.image : "", error: code.homeId === homeId ? code.error : "", retry: () => setAttempt(value => value + 1)};
}
