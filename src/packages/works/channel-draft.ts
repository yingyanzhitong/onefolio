export interface ChannelCover {id: string; url: string; existing?: boolean}
export interface ChannelVideo {feedId: string; cover: ChannelCover}
let draft: {key: string; videos: ChannelVideo[]} | null = null;
export function beginWorkChannels(key: string, videos: ChannelVideo[]) {draft = {key, videos};}
export function readWorkChannels() {return draft;}
export function addWorkChannel(video: ChannelVideo) {if (draft) draft = {...draft, videos: [...draft.videos, video]};}
export function clearWorkChannels(key: string) {if (draft?.key === key) draft = null;}
