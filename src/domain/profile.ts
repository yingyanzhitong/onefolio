export function normalizeContactPhones(values: string[]): string {
  const phones = values.map(value => value.trim()).filter(Boolean);
  if (phones.length > 3) throw new Error("最多可添加3个手机号");
  if (phones.some(value => !/^1(3\d|4[5-9]|5[0-35-9]|6[567]|7[0-8]|8\d|9[0-35-9])\d{8}$/.test(value)))
    throw new Error("请输入正确的手机号");
  if (new Set(phones).size !== phones.length) throw new Error("请勿重复添加手机号");
  return phones.join(",");
}
