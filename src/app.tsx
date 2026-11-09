import type { PropsWithChildren } from "react";
import {useDidShow, useLaunch, useError, useUnhandledRejection} from "@tarojs/taro";
import {recordRuntimeError} from "./services/diagnostics";
import {captureInvitation} from "./services/invitation-context";
import "./services/work-editor-preferences";
import "./styles/nutui";
import "./app.scss";
export default function App({ children }: PropsWithChildren) {
  useError(recordRuntimeError);
  useUnhandledRejection(event => recordRuntimeError(event.reason));
  useLaunch(options => captureInvitation(options.query?.inviteCode));
  useDidShow(options => captureInvitation(options?.query?.inviteCode));
  return children;
}
