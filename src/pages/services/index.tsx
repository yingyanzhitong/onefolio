import {useRouter} from "@tarojs/taro";
import {useHome} from "../../services/home";
import {visitorHomeId} from "../../domain/visitor-route";
import PageState from "../../components/PageState";
import ServicePortfolio from "../works/ServicePortfolio";

export default function Services() {
  const {params} = useRouter();
  const {home, error, retry} = useHome(visitorHomeId(params));
  if (!home) return <PageState error={error} retry={retry} />;
  return <ServicePortfolio home={home} templateId={Number(params.template) || home.templateId} />;
}
