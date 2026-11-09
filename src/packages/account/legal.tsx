import {useState} from "react";
import {Button, RichText, View} from "@tarojs/components";
import Taro, {useLoad} from "@tarojs/taro";
import PageState from "../../components/PageState";
import {getLegalDocument} from "../../services/auth";
import {ApiRequestError} from "../../services/api";
import {legalDocuments} from "../../domain/legal-documents";
import "./legal.scss";

export default function LegalDocument() {
  const [kind, setKind] = useState<"terms" | "privacy">("terms"), [html, setHtml] = useState<string | null>(null), [error, setError] = useState("");
  async function load(value: "terms" | "privacy") {
    setError("");
    try {const document = await getLegalDocument(value); setHtml(document.html); await Taro.setNavigationBarTitle({title: value === "terms" ? "用户条款" : "隐私政策"});}
    catch (failure) {
      if (failure instanceof ApiRequestError && failure.errorCode === "LEGAL_NOT_CONFIGURED") {
        setHtml(legalDocuments[value].html);
        await Taro.setNavigationBarTitle({title: value === "terms" ? "用户条款" : "隐私政策"});
      } else setError((failure as Error).message);
    }
  }
  useLoad(params => {const value = params.type === "privacy" || params.id === "0" ? "privacy" : "terms"; setKind(value); void load(value);});
  return html === null ? <PageState error={error} retry={() => void load(kind)} /> : <View className="account-legal common-page"><RichText nodes={html} /><Button className="legal-feedback" openType="feedback">意见反馈</Button></View>;
}
