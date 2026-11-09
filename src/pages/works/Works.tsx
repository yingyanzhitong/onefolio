import { useRouter } from "@tarojs/taro";
import { useHome } from "../../services/home";
import PageState from "../../components/PageState";
import WorkPortfolio from "./WorkPortfolio";
import ServicePortfolio from "./ServicePortfolio";
import { homeCollection } from "../../domain/collections";
import { visitorHomeId } from "../../domain/visitor-route";
export default function Works() {
  const { params } = useRouter();
  const { home, error, retry } = useHome(visitorHomeId(params));
  if (!home) return <PageState error={error} retry={retry} />;
  const services = params.kind === "services";
  if (!services) {
    const collection = params.cid || home.menus?.find(menu => menu.id === params.menu)?.collectionId;
    return <WorkPortfolio home={homeCollection(home, collection)} initialCategory={params.category || params.tabId || ""} templateId={Number(params.template) || home.templateId} />;
  }
  return <ServicePortfolio home={home} templateId={Number(params.template) || home.templateId} />;
}
