import Taro from "@tarojs/taro";
import {api, ApiRequestError, session, type LocalMediaFile} from "./api";
import {diagnosticHistory, setDiagnosticAccount} from "./diagnostics";

export function feedbackDiagnostics() {
  setDiagnosticAccount(session()?.homeId || "");
  const device = Taro.getDeviceInfo(), app = Taro.getAppBaseInfo();
  const pages = Taro.getCurrentPages();
  const page = pages[pages.length - 1]?.route || "pages/home/index";
  return {
    appVersion: process.env.TARO_APP_VERSION || "",
    environment: Taro.getAccountInfoSync().miniProgram.envVersion,
    page: `/${page.replace(/^\//, "").split("?")[0]}`,
    device: {brand: device.brand || "", model: device.model || "", system: device.system || "", platform: device.platform || "",
      wechatVersion: app.version || "", sdkVersion: app.SDKVersion || ""},
    ...diagnosticHistory(),
  };
}
export interface FeedbackInput {
  requestKey: string;
  content: string;
  imageIds: string[];
  diagnostics: ReturnType<typeof feedbackDiagnostics>;
}
export const sendFeedback = (input: FeedbackInput) => api<{id: string; createdAt: number}>("/v1/me/feedback", "POST", {...input});


export async function uploadFeedbackImage(file: LocalMediaFile, requestKey: string) {
  const ticket = await api<{id: string; status: string; created: boolean; upload?: {url: string; name: string; formData: Record<string, string>}}>(
    "/v1/me/feedback/images", "POST", {requestKey, name: file.path.split("/").pop() || "feedback-image", mime: file.mime, size: file.size});
  const complete = () => api<{id: string}>(`/v1/me/feedback/images/${ticket.id}/complete`, "POST", {});
  if (ticket.status === "complete") return {id: ticket.id};
  if (!ticket.created) {
    try {return await complete();}
    catch (error) {if (!(error instanceof ApiRequestError) || error.errorCode !== "UPLOAD_NOT_FOUND") throw error;}
  }
  if (!ticket.upload) throw new Error("未获取到图片上传授权，请重试");
  const result = await Taro.uploadFile({url: ticket.upload.url, filePath: file.path, name: ticket.upload.name,
    formData: ticket.upload.formData, timeout: 60000});
  if (result.statusCode < 200 || result.statusCode >= 300) throw new Error("图片上传失败，请重试");
  return complete();
}
