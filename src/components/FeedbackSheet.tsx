import {useEffect, useRef, useState} from "react";
import {Button, Image, ScrollView, Text, Textarea, View} from "@tarojs/components";
import {Close, Plus} from "@nutui/icons-react-taro";
import Taro from "@tarojs/taro";
import {ApiRequestError, session} from "../services/api";
import {feedbackDiagnostics, sendFeedback, uploadFeedbackImage, type FeedbackInput} from "../services/feedback";
import "./FeedbackSheet.scss";

interface FeedbackImage {key: string; path: string; size: number; mime: string;}
const newKey = () => `feedback-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function FeedbackSheet({visible, accountId, onClose}: {visible: boolean; accountId?: string; onClose: () => void}) {
  const [content, setContent] = useState(""), [images, setImages] = useState<FeedbackImage[]>([]);
  const [status, setStatus] = useState(""), [error, setError] = useState(""), [choosing, setChoosing] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const busy = useRef(false), picking = useRef(false), mounted = useRef(true);
  const uploaded = useRef(new Map<string, string>()), attempt = useRef<FeedbackInput | null>(null);
  useEffect(() => () => {mounted.current = false;}, []);
  useEffect(() => {
    setContent(""); setImages([]); setError(""); uploaded.current.clear(); attempt.current = null;
  }, [accountId]);
  function edited() {attempt.current = null; setError("");}
  function close() {
    if (busy.current) return;
    setKeyboardHeight(0); void Taro.hideKeyboard(); onClose();
  }
  async function chooseImages() {
    if (busy.current || picking.current || images.length >= 3) return;
    picking.current = true; setChoosing(true); setError("");
    try {
      const selection = await Taro.chooseImage({count: 3 - images.length, sizeType: ["compressed"], sourceType: ["album", "camera"]});
      const added: FeedbackImage[] = [];
      for (const file of selection.tempFiles) {
        if (file.size > 5 * 1024 ** 2) throw new Error("每张图片请控制在5MB以内");
        const info = await Taro.getImageInfo({src: file.path});
        const mime = ({jpeg: "image/jpeg", jpg: "image/jpeg", png: "image/png", webp: "image/webp"})[info.type.toLowerCase()];
        if (!mime) throw new Error("请选择JPG、PNG或WebP图片");
        added.push({key: newKey(), path: file.path, size: file.size, mime});
      }
      if (mounted.current && session()?.homeId === accountId) {setImages(previous => [...previous, ...added].slice(0, 3)); edited();}
    } catch (failure) {
      const value = failure as {message?: string; errMsg?: string};
      if (mounted.current && !/cancel/.test(value.errMsg || "")) setError(value.message || value.errMsg || "图片选择失败，请重试");
    } finally {picking.current = false; if (mounted.current) setChoosing(false);}
  }
  async function submit() {
    if (busy.current || picking.current) return;
    if (!content.trim() && !images.length) {setError("请填写反馈内容或添加图片"); return;}
    const current = session();
    if (!current || current.homeId !== accountId) {setError("登录状态已变化，请重新登录后提交"); return;}
    busy.current = true; setError(""); setStatus("正在上传图片…");
    try {
      const imageIds: string[] = [];
      for (const image of images) {
        let id = uploaded.current.get(image.key);
        if (!id) {id = (await uploadFeedbackImage(image, image.key)).id; uploaded.current.set(image.key, id);}
        imageIds.push(id);
      }
      if (session()?.token !== current.token) throw new Error("登录状态已变化，请重新登录后提交");
      attempt.current ||= {requestKey: newKey(), content: content.trim(), imageIds, diagnostics: feedbackDiagnostics()};
      if (mounted.current) setStatus("正在提交…");
      const saved = await sendFeedback(attempt.current);
      if (!saved.id) throw new Error("未收到反馈编号，请重试");
      if (mounted.current) {
        setContent(""); setImages([]); uploaded.current.clear(); attempt.current = null;
        setKeyboardHeight(0); void Taro.hideKeyboard(); onClose();
        void Taro.showToast({title: "反馈已提交，感谢你的建议", icon: "none"});
      }
    } catch (failure) {
      if (mounted.current && failure instanceof ApiRequestError && failure.errorCode === "FEEDBACK_IMAGE_INVALID") {
        uploaded.current.clear(); attempt.current = null;
        setImages(previous => previous.map(image => ({...image, key: newKey()})));
      }
      if (mounted.current) setError((failure as Error).message || "提交失败，请重试");
    } finally {busy.current = false; if (mounted.current) setStatus("");}
  }
  if (!visible) return null;
  const window = Taro.getWindowInfo();
  const height = Math.min(560, window.windowHeight - keyboardHeight - (window.statusBarHeight || 0) - 16);
  return <View className="feedback-layer">
    <View className="feedback-mask" catchMove onClick={close} />
    <View className="feedback-sheet" role="dialog" aria-label="意见反馈" style={{height: `${height}px`, bottom: `${keyboardHeight}px`}}>
      <View className="feedback-header"><Text>意见反馈</Text><Button className="feedback-close" aria-label="关闭反馈" disabled={Boolean(status)} onClick={close}><Close size={18} /></Button></View>
      <ScrollView className="feedback-body" scrollY>
        <Textarea className="feedback-content" value={content} maxlength={1000} disabled={Boolean(status)} fixed adjustPosition={false}
          placeholder="请描述遇到的问题或建议，也可以添加截图" placeholderStyle="color:#777"
          onInput={event => {setContent(event.detail.value); edited();}} onKeyboardHeightChange={event => setKeyboardHeight(event.detail.height)} />
        <View className="feedback-count">{content.length}/1000</View>
        <View className="feedback-images-label">添加图片<Text>选填，最多3张，每张5MB</Text></View>
        <View className="feedback-images">{images.map((image, index) => <View className="feedback-image" key={image.key}>
          <Image src={image.path} mode="aspectFill" onClick={() => void Taro.previewImage({current: image.path, urls: images.map(item => item.path)})} />
          <Button className="feedback-remove" aria-label={`移除第${index + 1}张图片`} disabled={Boolean(status)} onClick={() => {setImages(previous => previous.filter(item => item.key !== image.key)); uploaded.current.delete(image.key); edited();}}><Close size={12} color="#fff" /></Button>
        </View>)}{images.length < 3 && <Button className="feedback-add" disabled={Boolean(status) || choosing} onClick={() => void chooseImages()}><Plus size={22} /><Text>{choosing ? "选择中" : "添加图片"}</Text></Button>}</View>
        <View className="feedback-retention">图片不占用账号空间，上传后保留30天。</View>
        <View className="feedback-diagnostics">提交时将附带账号ID、设备与版本、当前页面及最近请求和错误摘要，方便定位问题。</View>
        {error && <View className="feedback-error" role="alert">{error}</View>}
      </ScrollView>
      <View className="feedback-footer" style={keyboardHeight ? {paddingBottom: "20rpx"} : {}}><Button className="feedback-submit" loading={Boolean(status)} disabled={Boolean(status) || choosing} onClick={() => void submit()}>{status || "提交反馈"}</Button></View>
    </View>
  </View>;
}
