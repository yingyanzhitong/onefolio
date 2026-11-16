import {useEffect, useRef, useState} from "react";
import {useDidShow} from "@tarojs/taro";
import {cachedAccount, getAccount, session} from "./api";

export function useAccount() {
  const [account, setAccount] = useState(cachedAccount);
  const sequence = useRef(0);
  useEffect(() => () => {sequence.current++;}, []);
  useDidShow(() => {
    const token = session()?.token;
    const request = ++sequence.current;
    setAccount(previous => cachedAccount() || (token && previous?.home.id === session()?.homeId ? previous : null));
    if (!token) return;
    void getAccount().then(value => {
      if (request === sequence.current && session()?.token === token) setAccount(value);
    }).catch(() => {
      if (request === sequence.current && !session()) setAccount(null);
    });
  });
  return [account, setAccount] as const;
}
