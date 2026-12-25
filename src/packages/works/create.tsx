import {imageUrl} from "../../domain/image-url";
import {useEffect, useRef, useState} from "react";
import {Image, Input, ScrollView, Textarea, Video, View} from "@tarojs/components";
import Taro, {useRouter, useUnload, useDidShow} from "@tarojs/taro";
import PageState from "../../components/PageState";
import OriginalFieldRow from "../../components/OriginalFieldRow";
import {api, uploadMedia} from "../../services/api";
import {profileFailure, useAccount} from "../../services/profile";
import {coverFile} from "../../services/covers";
import type {HomePage} from "../../types/home";
import {prepareWorkImages} from "./prepare-images";
import WorkHeader, {workHeaderMetrics} from "./WorkHeader";
import {beginWorkPassword, clearWorkPassword, workPasswordPatch} from "./password-draft";
import {beginWorkCategories, readWorkCategories, clearWorkCategories} from "./category-draft";
import {workCategory} from "../../domain/work-categories";
import {newWorkPreferences, rememberChosenWorkLayout, rememberSavedWorkPreferences} from "../../services/work-editor-preferences";
import {useGridDrag} from "./useGridDrag";
import {beginWorkChannels, readWorkChannels, clearWorkChannels, type ChannelVideo} from "./channel-draft";
import "./create.scss";

interface Uploaded {id: string; url: string; mime: string; existing?: boolean}
export default function WorkEditor() {
  const {params} = useRouter(), {account, error, retry} = useAccount();
  const [step, setStep] = useState(1), [kind, setKind] = useState<"image" | "video">("image");
  const [media, setMedia] = useState<Uploaded[]>([]), [cover, setCover] = useState<Uploaded | null>(null), [name, setName] = useState(""), [description, setDescription] = useState("");
  const [cutCover, setCutCover] = useState<Uploaded | null>(null), [coverAspectRatio,setCoverAspectRatio] = useState<number | null>(null);
  const [headerImage, setHeaderImage] = useState<Uploaded | null>();
  const [categoryIds, setCategoryIds] = useState<string[]>([]), [published, setPublished] = useState(true), [allowSave, setAllowSave] = useState(true);
  const [showCreatedAt, setShowCreatedAt] = useState(true);
  const [layout, setLayout] = useState<0 | 1 | 2>(0), [progress, setProgress] = useState<number | null>(null), [saving, setSaving] = useState(false);
  const [cropping,setCropping] = useState(false);
  const [channels,setChannels] = useState<ChannelVideo[]>([]);
  const initialized = useRef(""), busy = useRef(false), requestKey = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const passwordKey = useRef("");
  const windowWidth=Taro.getWindowInfo().windowWidth;
  const cellWidth=Math.round((windowWidth-16*windowWidth/750)/4*2)/2, cellHeight=Math.floor(180*windowWidth/750);
  const images=media.filter(item=>item.mime.startsWith("image/")), videos=media.filter(item=>item.mime.startsWith("video/"));
  const currentMedia=kind === "image" ? images : videos;
  const storedHeaderImage = account?.home.works.find(item => item.id === params.id)?.headerImage;
  const headerImageUrl = headerImage === undefined ? storedHeaderImage : headerImage?.url;
  const dragging=useGridDrag(images.map(item=>item.id),cellWidth,cellHeight,4,1,(from,to)=>{setMedia(previous=>{const next=previous.filter(item=>item.mime.startsWith("image/"));next.splice(to,0,next.splice(from,1)[0]);return [...next,...previous.filter(item=>item.mime.startsWith("video/"))];});},progress !== null || saving);
  const reference=(item:Uploaded)=>item.existing?{url:item.url}:{mediaId:item.id};
  useUnload(() => {clearWorkPassword(passwordKey.current); clearWorkCategories(passwordKey.current); clearWorkChannels(passwordKey.current);});
  useDidShow(() => {const draft = readWorkCategories(); if (draft?.key === passwordKey.current) setCategoryIds(draft.ids); const videoDraft=readWorkChannels();if(videoDraft?.key===passwordKey.current)setChannels(videoDraft.videos);});
  useEffect(() => {
    if (!account || initialized.current === account.home.id) return;
    initialized.current = account.home.id;
    setHeaderImage(undefined);
    passwordKey.current = `${account.home.id}:${params.id || requestKey.current}`;
    beginWorkPassword(passwordKey.current, Boolean(account.home.works.find(item => item.id === params.id)?.accessPasswordEnabled));
    const existingWork = account.home.works.find(item => item.id === params.id);
    const existingChannels=(existingWork?.detail?.media || []).filter(item=>item.type===2).map(item=>({feedId:item.feedId || "",cover:{id:item.id,url:item.poster || item.url,existing:true}}));
    beginWorkChannels(passwordKey.current,existingChannels);setChannels(existingChannels);
    const initialCategories=existingWork?.categoryIds || (existingWork?.categoryId ? [existingWork.categoryId] : params.category&&workCategory(account.home.categories,params.category)?[params.category]:[]);
    beginWorkCategories(passwordKey.current, initialCategories);setCategoryIds(initialCategories);
    if (!params.id) {
      const preferences = newWorkPreferences(account.home.workDefaults);
      setAllowSave(preferences.imageSavingAllowed); setShowCreatedAt(preferences.showCreatedAt); setLayout(preferences.layout);
    }
    if (params.id) {
      const work = account.home.works.find(item => item.id === params.id);
      if (!work) return;
      const values=work.detail?.media?.length?work.detail.media:work.videoUrl?[{id:work.id,type:1,url:work.videoUrl}]:work.images.map((url,index)=>({id:`${work.id}-${index}`,type:0,url}));
      const files=values.filter(item=>item.type!==2).map(item=>({id:item.id,url:item.url,mime:item.type===0?"image/jpeg":"video/mp4",existing:true}));
      setMedia(files);setKind(files.some(item=>item.mime.startsWith("image/"))?"image":"video");
      setCover(files.find(item=>item.url===work.cover) || (work.cover?{id:work.id+"-cover",url:work.cover,mime:"image/jpeg",existing:true}:null));
      setCutCover(work.cutCover?{id:work.id+"-cut-cover",url:work.cutCover,mime:"image/jpeg",existing:true}:null);setCoverAspectRatio(Number(work.coverAspectRatio)||null);
      setName(work.name); setDescription(work.description); setCategoryIds(work.categoryIds || (work.categoryId ? [work.categoryId] : []));
      setPublished(work.published !== false); setAllowSave(work.detail?.imageSavingAllowed !== false); setLayout(work.detail?.layout || 0);
      setShowCreatedAt(work.detail?.showCreatedAt !== false);
    }
  }, [account?.home.id]);
  async function choose() {
    if (busy.current || !account) return;
    if (kind === "video") {
      try {
        if (videos.length+channels.length >= (account.plan === "team" ? 5 : 1)) return void Taro.showToast({title:"当前作品已达视频上传上限",icon:"none"});
        const {tapIndex}=await Taro.showActionSheet({itemList:["视频号视频","本地视频"]});
        if (tapIndex===0) {beginWorkChannels(passwordKey.current,channels);await Taro.navigateTo({url:"/packages/works/channel-video"});return;}
      } catch {return;}
    }
    if (kind === "video" && !account.capabilities.videoMaxBytes) {await Taro.showModal({title: "提示", content: "当前套餐仅支持外链视频作品", showCancel: false}); return;}
    busy.current = true;
    try {
      const remaining = kind === "video" ? (account.plan === "team" ? 5 : 1) - videos.length - channels.length : (account.capabilities.workImageMaxCount || 20)-images.length;
      if (remaining <= 0) {void Taro.showToast({title:kind==="video"?"当前作品已达视频上传上限":"当前作品已达图片上传上限",icon:"none"});return;}
      const selected = await Taro.chooseMedia({count: Math.min(20,remaining), mediaType: [kind], sourceType: ["album"], sizeType: ["original"]});
      const chosen = await Promise.all(selected.tempFiles.map(async item => {
        if (kind === "image") return coverFile(item.tempFilePath);
        await Taro.getVideoInfo({src: item.tempFilePath});
        return {path: item.tempFilePath, size: item.size, mime: "video/mp4"};
      }));
      if (kind === "video" && chosen.some(file => file.size > account.capabilities.videoMaxBytes))
        throw Error("视频大小超过当前套餐限制");
      const files = kind === "image" ? await prepareWorkImages(chosen, account.capabilities.workImageMaxBytes) : chosen;
      for (let index = 0; index < files.length; index++) {
        setProgress(Math.floor(index / files.length * 100));
        const uploaded = await uploadMedia(files[index], `${requestKey.current}-${Date.now()}-${index}`, kind === "image" ? "work-image" : undefined, value => setProgress(Math.floor((index + value / 100) / files.length * 100)));
        setMedia(previous => [...previous, uploaded]);
        if (kind === "image") setCover(previous => previous || uploaded);
      }
    } catch (failure) {if (!/chooseMedia:fail cancel/.test((failure as {errMsg?: string}).errMsg || "")) profileFailure(failure);}
    finally {setProgress(null); busy.current = false;}
  }
  async function cropCover() {
    if (busy.current || !cover) return;
    busy.current = true;setCropping(true);
    try {
      const original = await Taro.getImageInfo({src:cover.url});
      let path = original.path;
      // 原版在原生裁切不可用或失败时，继续使用原图作为封面衍生文件。
      try {path=(await Taro.cropImage({src:path,cropScale:"16:9"})).tempFilePath;} catch {}
      const [file] = await prepareWorkImages([await coverFile(path)], account?.capabilities.workImageMaxBytes);
      if (!file) return;
      const info = await Taro.getImageInfo({src:file.path});
      setProgress(0);const uploaded=await uploadMedia(file,`${requestKey.current}-crop-${Date.now()}`,"work-image",setProgress);
      setCutCover(uploaded);setCoverAspectRatio(Number((info.width/info.height).toFixed(2)));
    } catch (failure) {profileFailure(failure);}
    finally {setProgress(null);busy.current=false;setCropping(false);}
  }
  async function chooseHeaderImage() {
    if (busy.current || !account) return;
    busy.current = true;
    try {
      if (headerImageUrl) {
        const {tapIndex} = await Taro.showActionSheet({itemList: ["更换置顶图", "恢复默认"]});
        if (tapIndex === 1) {
          setHeaderImage(null);
          return;
        }
      }
      const {tempFiles} = await Taro.chooseMedia({count:1, mediaType:["image"], sourceType:["album"], sizeType:["original"]});
      if (!tempFiles[0]) return;
      const [file] = await prepareWorkImages([await coverFile(tempFiles[0].tempFilePath)], account.capabilities.workImageMaxBytes);
      if (!file) return;
      setProgress(0);
      const uploaded = await uploadMedia(file, `${requestKey.current}-header-${Date.now()}`, "work-image", setProgress);
      setHeaderImage(uploaded);
    } catch (failure) {
      if (!/cancel/i.test((failure as {errMsg?: string}).errMsg || "")) profileFailure(failure);
    } finally {
      setProgress(null);
      busy.current = false;
    }
  }
  async function save() {
    if (busy.current) return;
    if (!name.trim()) {void Taro.showToast({title: "请填写名称", icon: "none"}); return;}
    busy.current = true; setSaving(true);
    try {
      const payload = {name: name.trim(), description, categoryIds, published, layout, imageSavingAllowed: allowSave, showCreatedAt,
        ...(headerImage !== undefined ? {headerImageMediaId: headerImage?.id ?? null} : {}), ...workPasswordPatch()};
      const ordered=[...images,...videos];
      const channelMedia=channels.map(item=>({feedId:item.feedId,poster:item.cover.existing?{url:item.cover.url}:{mediaId:item.cover.id}}));
      await api<{home: HomePage}>(params.id ? `/v1/me/works/${encodeURIComponent(params.id)}` : "/v1/me/works", params.id ? "PATCH" : "POST", {...payload,coverAspectRatio, ...(params.id ? {media:[...ordered.map(reference),...channelMedia],...(cover?{cover:reference(cover)}:{}),cutCover:cutCover?reference(cutCover):null} : {mediaIds: ordered.map(item => item.id),...(channelMedia.length?{channelVideos:channelMedia}:{}),...(cover?{coverMediaId:cover.id}:{}),...(cutCover?{cutCoverMediaId:cutCover.id}:{}),requestKey: requestKey.current})});
      rememberSavedWorkPreferences({imageSavingAllowed: allowSave, showCreatedAt, layout});
      void Taro.showToast({title: "保存成功", icon: "none"});
      if (params.id) await Taro.navigateBack(); else await Taro.redirectTo({url: "/packages/works/manage"});
    } catch (failure) {profileFailure(failure);}
    finally {busy.current = false; setSaving(false);}
  }
  if (!account) return <PageState error={error} retry={retry} />;
  if (params.id && !account.home.works.some(item => item.id === params.id)) return <PageState error="作品不存在或已删除" retry={retry} />;
  const {height} = workHeaderMetrics(), disabled = saving || cropping || progress !== null;
  function back() {if (disabled) return; if (step === 2) setStep(1); else void Taro.navigateBack();}
  function toggle(value: boolean, change: (next: boolean) => void) {return <View className={`work-switch ${value ? "on" : ""}`} onClick={() => !disabled && change(!value)}><View /></View>;}
  async function chooseLayout() {
    if (disabled) return;
    try {const {tapIndex}=await Taro.showActionSheet({itemList:["单图","拼图","瀑布流"]});const value=[0,2,1][tapIndex] as 0|1|2;rememberChosenWorkLayout(value);setLayout(value);}
    catch {}
  }
  const headerImageField = <OriginalFieldRow title="置顶图" className="work-header-image-field" bordered onClick={() => void chooseHeaderImage()}>
    {headerImageUrl ? <Image className="work-header-image-thumb" mode="aspectFill" src={imageUrl(headerImageUrl, 200)} /> : <View className="work-header-image-default">{images.length ? "沿用封面" : "未设置"}</View>}
  </OriginalFieldRow>;
  return <View className={`work-editor has-media-scroll ${kind}-upload`}>
    <WorkHeader title={params.id ? "编辑作品" : "新建作品"} onBack={back} /><ScrollView className="work-editor-scroll" scrollY={!dragging.drag}><View className="work-editor-scroll-content"><View style={{height: `${height}px`, boxSizing: "content-box", borderBottom: "1px solid rgba(0,0,0,.05)"}} />
    <View className="content">
      {step === 1 ? <>
        <View className="upload-tabs">{(["image", "video"] as const).map((value, index) => <View key={value} className={`upload-tab ${kind === value ? "active" : ""}`} onClick={() => {if (!disabled) setKind(value);}}>{["上传图片", "上传视频"][index]}</View>)}</View>
        {!currentMedia.length && (kind === "image" || !channels.length) ? <View className="upload-content" onClick={() => void choose()}><Image className="upload-icon" src="/packages/works/static/upload.png" /><View className="upload-txt">{kind === "image" ? "上传作品图片" : "上传作品视频"}</View></View> : kind === "image" ? <>
          <View className="upload-content"><View className="cover-image-host"><Image className="cover-img" mode="aspectFill" src={imageUrl(cutCover?.url || cover?.url || images[0].url, 600)} /></View><View className="edit-cover" onClick={()=>void cropCover()}>编辑封面</View></View>
          {headerImageField}
          <View className="drag-container"><View className="work-image-grid" style={{height:`${Math.ceil((images.length+1)/4)*cellHeight}px`}}>
            <View className="work-grid-position fixed-upload" style={{width:`${cellWidth}px`,height:`${cellHeight}px`}}><View className="work-image-add" onClick={() => void choose()}><Image src="/static/index/plus-icon.png" /></View></View>
            {images.map((item,index)=><View key={item.id} className={`work-grid-position ${dragging.drag?.id===item.id?"dragging":""}`} style={{width:`${cellWidth}px`,height:`${cellHeight}px`,transform:`translate(${(index+1)%4*cellWidth+(dragging.drag?.id===item.id?dragging.drag.x:0)}px,${Math.floor((index+1)/4)*cellHeight+(dragging.drag?.id===item.id?dragging.drag.y:0)}px)`}} onTouchStart={event=>dragging.start(item.id,event)} onLongPress={()=>dragging.hold(item.id)} onTouchMove={event=>dragging.move(item.id,event)} onTouchEnd={dragging.end} onTouchCancel={dragging.cancel}>
              <View className="work-image-cell"><Image className="work-img" mode="aspectFill" src={imageUrl(item.url, 400)} onClick={() => {if(dragging.allowClick()&&!disabled){setCover(item);setCutCover(null);setCoverAspectRatio(null);}}} /><Image className="remove-icon" src="/packages/works/static/remove-icon.png" onClick={event=>{event.stopPropagation();if(disabled)return;if(cover?.id===item.id){void Taro.showToast({title:"请勿删除封面",icon:"none"});return;}setMedia(previous=>previous.filter(value=>value.id!==item.id));}} /></View>
            </View>)}
          </View></View>
          <View className="upload-info has-space">·长按小图拖动排序，点击小图可更换为封面；</View>
        </> : <>{videos.map(item => <View className="video-wrapper" key={item.id}><Video src={item.url} controls /><Image className="del-icon" src="/static/common/remove-icon.png" onClick={() => !disabled&&setMedia(previous => previous.filter(value => value.id !== item.id))} /></View>)}{channels.map(item=><View className="video-wrapper channel-preview" key={item.feedId}><Image className="sp-video" src={imageUrl(item.cover.url, 600)} mode="aspectFit"/><Image className="play-icon" src="/static/index/play-icon.png" onClick={()=>void Taro.openChannelsActivity({finderUserName:account.home.finderUserName || "",feedId:item.feedId}).catch(()=>void Taro.showToast({title:"视频有误",icon:"none"}))}/><Image className="del-icon" src="/static/common/remove-icon.png" onClick={()=>{if(!disabled){const next=channels.filter(value=>value.feedId!==item.feedId);setChannels(next);beginWorkChannels(passwordKey.current,next);}}}/></View>)}{account.plan === "team" && videos.length+channels.length < 5 && <View className="upload-info" onClick={() => void choose()}>继续添加视频</View>}</>}
        {kind === "video" && <><View className="upload-info has-space">* 推荐电脑端上传视频，速度更快更稳定；</View><View className="upload-info">* 企业/通用小程序支持视频展示，个人小程序请外链视频号视频；</View><View className="upload-info">* 每个作品，团队版最多上传5个视频；</View><View className="upload-info">* 视频播放为特殊类目，规则受微信政策影响可能调整；</View></>}
        {kind === "video" && !images.length && Boolean(videos.length || channels.length) && headerImageField}
      </> : <View className="work-settings">
        <View className="second-content"><View className="wrap"><Input className="work-title-input" placeholder="添加作品标题" placeholderStyle="color:#bdbdbd" maxlength={30} value={name} onInput={event => setName(event.detail.value)} /><Textarea className="m-textarea" maxlength={500} placeholder="添加作品描述" placeholderStyle="color:#999" value={description} onInput={event => setDescription(event.detail.value)} /></View></View>
        <OriginalFieldRow title="作品分类" value={categoryIds.map(id => workCategory(account.home.categories,id)?.name).filter(Boolean).join(",")} placeholder="请选择分类" align="left" bordered onClick={() => void Taro.navigateTo({url:"/packages/works/categories?origin=1"})} />
        <View className="work-setting-group"><OriginalFieldRow title="公开" bordered hideInput hideArrow>{toggle(published, value=>{setPublished(value);void Taro.showToast({title:`已${value?"公开":"隐藏"}作品`,icon:"none"});})}</OriginalFieldRow><OriginalFieldRow title="允许保存图片" bordered hideInput hideArrow>{toggle(allowSave, value=>{setAllowSave(value);void Taro.showToast({title:`已${value?"允许":"禁止"}保存图片`,icon:"none"});})}</OriginalFieldRow><OriginalFieldRow title="访问密码" hideInput onClick={() => void Taro.navigateTo({url: "/packages/works/password"})} /></View>
        <View className="work-setting-group"><OriginalFieldRow title="图片布局" value={{0: "单图", 1: "瀑布流", 2: "拼图"}[layout]} align="left" bordered onClick={()=>void chooseLayout()} /><OriginalFieldRow title="水印设置" align="left" value={account.home.watermark?.enabled ? "开启" : "关闭"} onClick={() => void Taro.navigateTo({url: "/packages/watermark/index"})} /></View>
      </View>}
    </View>
    </View></ScrollView>
    <View className="bottom-section"><View className={`global-btn ${disabled || step === 1 && !media.length && !channels.length ? "disabled" : ""}`} onClick={() => {if (disabled) return; if (step === 1) {if (media.length || channels.length) setStep(2); else void Taro.showToast({title: "请上传图片或视频", icon: "none"});} else void save();}}>{saving ? "保存中..." : step === 1 ? "下一步" : "保存"}</View></View>
    {progress !== null && <View className="work-upload-overlay"><View className="popup-mask" catchMove /><View className="m-popup__wrapper center"><View className="upload-pop"><View className="upload-pop__title">正在上传</View><View className="upload-pop__process">已完成{progress}%</View><View className="process-wrapper"><View className="inner-process" style={{width: `${progress}%`}} /></View></View></View></View>}
  </View>;
}
