export interface VisitorRecord {
  id: string;
  visitorId: string;
  type: number;
  visitOrShareTypeName?: string;
  visitorSource: number;
  visitTime2: string;
  visitorVo: {nickName: string; avatarUrl: string; phone: string; total: number; isBlack?: boolean; blockable?: boolean};
}
export interface VisitorGroup {
  dateTime: string;
  visitorRecordInfos: VisitorRecord[];
}
export interface VisitorReport {
  scope: "home-views";
  isMember: boolean;
  totalVisits: number;
  todayVisits: number;
  addVisits: number;
  todaySeeVisitor: number;
  todayNewVisitor: number;
  visitorTotal: number;
  visitorRecordResultVo: {timeGroupVisitorRecordVos: VisitorGroup[]};
  hasMore: boolean;
}
