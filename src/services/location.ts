import Taro from "@tarojs/taro";

/** 仅由用户点击触发地图选点；取消属于正常操作。 */
export async function choosePlace(latitude?: number, longitude?: number) {
  try {
    return await Taro.chooseLocation({latitude, longitude});
  } catch (failure) {
    const message = (failure as {errMsg?: string; message?: string})?.errMsg || (failure as Error)?.message || "";
    if (/cancel/i.test(message)) return null;
    throw new Error(/auth|deny|denied|permission|privacy/i.test(message)
      ? "地图权限未开启，请检查微信授权或手动填写地点"
      : "地图暂不可用，请稍后重试或手动填写地点");
  }
}
