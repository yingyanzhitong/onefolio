import {Check, Close} from "@nutui/icons-react-taro";
import {Text, View} from "@tarojs/components";
import {membershipComparison, membershipPlans} from "../../domain/membership";
import {APP_NAME} from "../../config/brand";
import "./equity.scss";

export default function MembershipEquity() {
  return <View className="more">
    <View className="equity-table">
      <View className="table-row table-head"><View className="feature-name">权益</View>{membershipPlans.map(item => <View className={`value plan-${item.id}`} key={item.id}>{item.name}</View>)}</View>
      {membershipComparison.map(group => <View key={group.section}>
        <View className="table-section">{group.section}</View>
        {group.rows.map(row => <View className="table-row" key={row.title}>
          <View className="feature-name">{row.title}{"note" in row && <View className="feature-note">{row.note}</View>}</View>
          {row.values.map((value, index) => <View className="value" key={index}>{typeof value === "boolean" ? value ? <Check color="#3476dd" size={18} /> : <Close color="#999" size={14} /> : value}</View>)}
        </View>)}
      </View>)}
    </View>
    <View className="desc">· 单作品为一组照片集，图片数量和视频大小以当前账号的上传提示为准。</View>
    <View className="desc">· 存储空间按实际上传文件占用量计算，图片数量为估算值。</View>
    <View className="desc">· 通用小程序统一使用<Text>{APP_NAME}</Text>名称和图标，各版本均使用通用展示小程序。</View>
    <View className="desc">· 当前为套餐目录展示，尚在接入的功能详见会员中心说明。</View>
  </View>;
}
