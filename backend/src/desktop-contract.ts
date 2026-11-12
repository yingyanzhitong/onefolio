// 保留恢复客户端的请求与返回形状，身份、配额、媒体和公共主页由 desktop.ts 接入现有服务。
import { DesktopRepository as Repository, type Row } from "./desktop-store";

export type RequestOptions = {
  data?: Row | Row[];
  params?: Row;
  method?: string;
};
export type ApiReply = { code: 200; data: any; msg: string };
class ContractError extends Error {
  data: { code: number; msg: string };
  msg: string;
  constructor(message: string) {
    super(message);
    this.msg = message;
    this.data = { code: 400, msg: message };
  }
}

const LIST_TABLES = new Set([
  "scheduleType",
  "servicePackageClassify",
  "userCustomerChannelSet",
  "userCustomerLevelSet",
  "selectPhotoPreset",
  "navigationMenu",
  "imageText",
  "servicePackage",
]);
const CONFIG_KEYS: Record<string, [string, string]> = {
  "config/queryUserLayoutType": ["opus_layout", "4"],
  "config/queryUserClassifyStyle": ["classify_style", "0"],
  "config/queryOpusShowPosition": ["opus_show_position", "0"],
  "config/queryUserShowHeaders": ["opus_show_headers", "0"],
  "config/queryOpusClassifyShowAll": ["opus_classify_show_all", "0"],
  "config/queryUserPackageSort": ["service_package_sort", "0"],
  "config/queryShareLinkCover": ["share_link_cover", ""],
  "config/queryHomeVideoConfig": ["home_cover_show_type", "1"],
};

export function createDesktopContract(repo: Repository) {
  const setting = (key: string, fallback: any) =>
    repo.state.settings[key] ?? fallback;
  const writeSetting = (key: string, value: any) => {
    const previous = repo.state.settings[key];
    const next =
      previous &&
      value &&
      typeof previous === "object" &&
      typeof value === "object" &&
      !Array.isArray(previous) &&
      !Array.isArray(value)
        ? { ...previous, ...value }
        : value;
    repo.state.settings[key] = next;
    repo.save();
    return next;
  };
  const readConfig = (key: string, collectionId?: unknown, fallback = "0") => {
    const collection =
      collectionId == null || collectionId === "" ? null : Number(collectionId);
    const existing = repo
      .rows("userConfig")
      .find(
        (row) =>
          row.configKey === key && (row.collectionId ?? null) === collection,
      );
    if (existing) return existing;
    const legacyPath = Object.keys(CONFIG_KEYS).find(
      (path) => CONFIG_KEYS[path][0] === key,
    );
    const legacy =
      repo.state.settings[key] ??
      (legacyPath ? repo.state.settings[legacyPath] : undefined);
    return {
      id: `${key}:${collection ?? ""}`,
      configKey: key,
      configValue: String(legacy?.configValue ?? legacy ?? fallback),
      collectionId: collection,
    };
  };
  const saveConfig = (input: Row, fallbackKey?: string) => {
    const existing = repo
      .rows("userConfig")
      .find((row) => String(row.id) === String(input.id));
    const defaultKey = Object.values(CONFIG_KEYS).find(
      ([key]) => input.id === `${key}:${input.collectionId ?? ""}`,
    )?.[0];
    const key = input.configKey || existing?.configKey || fallbackKey || defaultKey;
    if (!key) throw new Error("配置键缺失，请重新打开设置后重试。");
    const current = readConfig(
      key,
      input.collectionId ?? existing?.collectionId,
    );
    return repo.upsert("userConfig", {
      ...current,
      ...input,
      id: current.id,
      configKey: key,
      collectionId: current.collectionId,
      configValue: String(input.configValue ?? current.configValue),
    });
  };
  const projectInfo = (id: unknown): Row | null => {
    const project = repo
      .rows("selectPhoto")
      .find((row) => String(row.id) === String(id));
    if (!project) return null;
    const details = repo
      .rows("selectPhotoDetail")
      .filter((row) => String(row.selectPhotoId) === String(id));
    const {
      selectPhotoDetails: _photos,
      selectPhotoDetailInfos: _details,
      __oriPicTotal: _originals,
      __jxPicTotal: _retouched,
      __selectedTotal: _selected,
      ...metadata
    } = project;
    return {
      ...metadata,
      showId: String(project.id),
      oriPicTotal:
        project.__oriPicTotal ??
        details.filter((row) => Number(row.type) === 0).length,
      jxPicTotal:
        project.__jxPicTotal ??
        details.filter((row) => Number(row.type) === 2).length,
      selectedTotal:
        project.__selectedTotal ??
        details.filter((row) => row.isSelected === true || row.isSelected === 1)
          .length,
      selectPhotoDetails: [],
      selectPhotoDetailInfos: [],
    };
  };
  const collectionInfo = (row: Row) => {
    const legacyDefault =
      row.isCommon == null && row.name === "默认作品集" && row.id === 1;
    const works = repo
      .rows("opus")
      .filter((work) => String(work.collectionId) === String(row.id));
    return {
      ...row,
      isCommon: row.isCommon ?? (legacyDefault ? 0 : 1),
      isDefault: legacyDefault ? 0 : (row.isDefault ?? 1),
      opusTotal: works.length,
      coverUrls: row.coverUrls?.length
        ? row.coverUrls
        : works
            .slice(0, 3)
            .map((work) => work.coverUrl)
            .filter(Boolean),
    };
  };
  return async (
    url: string,
    options: RequestOptions = {},
  ): Promise<ApiReply> => {
    try {
      const parsed = new URL(url, "http://folio.local");
      const path = parsed.pathname.replace(/^\//, "");
      // Mirror a JSON API boundary: Vue may pass nested reactive proxies.
      const input = JSON.parse(
        JSON.stringify({
          ...Object.fromEntries(parsed.searchParams),
          ...options.params,
          ...(Array.isArray(options.data)
            ? { items: options.data }
            : (options.data ?? {})),
        }),
      ) as Row;
      const [table, action = ""] = path.split("/");
      let data: any;
      switch (path) {
        case "homeBasic/edit":
          Object.assign(repo.state.profile, input);
          repo.save();
          data = repo.state.profile;
          break;
        case "card/getCardInfo":
          data = {
            id: 1,
            name: repo.state.profile.name,
            logoUrl: repo.state.profile.logoUrl,
            phone: repo.state.profile.phone || "",
            wechat: repo.state.profile.wechat || "",
            shareUrl: "",
            exclusiveShareUrl: "",
            ...setting("card", {}),
          };
          break;
        case "card/edit":
          data = writeSetting("card", input);
          break;
        case "homeCoverVideo/getCurrentLogin":
          data = {
            homeCoverInfos: repo
              .rows("homeCoverVideo")
              .filter((row) => Number(row.type ?? 0) === 0),
            homeVideoInfo:
              repo.rows("homeCoverVideo").find((row) => row.type === 1) ?? null,
            homeVideoV2: {
              ...setting("homeVideoV2", {}),
              ...repo.rows("homeCoverVideo").find((row) => row.type === 2),
            },
          };
          break;
        case "homeCoverVideo/batchAddOrEdit": {
          const type = Number(input.type ?? 0);
          repo.state.tables.homeCoverVideo = repo
            .rows("homeCoverVideo")
            .filter((row) => Number(row.type ?? 0) !== type);
          for (const item of input.homeCoverVideoInfos ??
            input.items ??
            input.homeCoverInfos ??
            [])
            repo.upsert("homeCoverVideo", { ...item, type });
          data = repo.rows("homeCoverVideo");
          break;
        }
        case "imageText/getCurrentLogin":
          data = repo.rows("imageText")[0] ?? {
            title: "",
            content: "",
            imageUrl: "",
            images: [],
          };
          break;
        case "navigationMenu/getCurrentLogin":
          data = repo.rows("navigationMenu");
          break;
        case "config/queryUserShowHeaders":
        case "config/queryUserLayoutType":
        case "config/queryUserClassifyStyle":
        case "config/queryOpusShowPosition":
        case "config/queryOpusClassifyShowAll":
        case "config/queryUserPackageSort":
        case "config/queryShareLinkCover":
        case "config/queryHomeVideoConfig":
          data = readConfig(
            CONFIG_KEYS[path][0],
            input.collectionId,
            CONFIG_KEYS[path][1],
          );
          break;
        case "config/queryByKeyAndUserId":
          data = readConfig(input.configKey, input.collectionId);
          break;
        case "config/queryOpusLayoutOption":
          data = [
            {
              name: "单列适应",
              configValue: "4",
              picUrl: "/renderer/assets/dlsy-u8Wgd5Sn.png",
            },
            {
              name: "双列适应",
              configValue: "3",
              picUrl: "/renderer/assets/slsy-CUXec7UZ.png",
            },
            {
              name: "双列竖图",
              configValue: "2",
              picUrl: "/renderer/assets/slst-BGTYvLZv.png",
            },
            {
              name: "单列横图",
              configValue: "0",
              picUrl: "/renderer/assets/dlht-NylcRZOX.png",
            },
            {
              name: "双列横图",
              configValue: "1",
              picUrl: "/renderer/assets/slht-oiIacgzK.png",
            },
          ];
          break;
        case "config/queryOpusShowPositionOption":
        case "config/queryOpusShowHeadOption":
          data = [];
          break;
        case "config/queryWatemarkTemPic":
          data = "";
          break;
        case "config/getSupportPayMethod":
          data = [];
          break;
        case "config/edit":
          data = saveConfig(input);
          break;
        case "config/addUserConfig":
          data = saveConfig(input).id;
          break;
        case "config/updateHomeVideoConfig":
          data = writeSetting("homeVideoV2", input);
          break;
        case "config/updateOpusShowPosition":
          data = saveConfig(input, "opus_show_position").id;
          break;
        case "opusWatermarkSet/getCurrentLogin":
          data = setting("watermark", {
            id: 1,
            content: "",
            onOff: 0,
            spreadType: 0,
            transparency: 25,
            watermarkType: 0,
            fontSize: 24,
            imageUrl: "",
            position: 0,
          });
          break;
        case "opusWatermarkSet/add":
        case "opusWatermarkSet/edit":
          data = writeSetting("watermark", input);
          break;
        case "opusGeneralSet/getCurrentLogin":
          data = setting("general", {
            id: 1,
            isShowName: 0,
            isShowCreateTime: 0,
            isShowPageView: 0,
            isShowMore: 0,
          });
          break;
        case "opusGeneralSet/edit":
          data = writeSetting("general", input);
          break;
        case "opusCollection/getDefault": {
          const rows = repo.rows("opusCollection").map(collectionInfo);
          data = rows.find((row) => row.isDefault === 0) ?? rows[0];
          break;
        }
        case "opusCollection/getCurrentLogin":
          data = repo.page(
            "opusCollection",
            input,
            repo.rows("opusCollection").map(collectionInfo),
          );
          break;
        case "opusCollection/getById": {
          const row = repo
            .rows("opusCollection")
            .find((row) => String(row.id) === String(input.id));
          data = row ? collectionInfo(row) : null;
          break;
        }
        case "opusClassify/getCurrentLogin": {
          const filter = input.param ?? input;
          const rows: Row[] = repo
            .rows("opusClassify")
            .filter(
              (row) =>
                !filter.collectionId ||
                String(row.collectionId) === String(filter.collectionId),
            )
            .map((row) => ({ ...row, childList: [] as Row[] }));
          const roots: Row[] = [];
          for (const row of rows) {
            const parent = row.parentId
              ? rows.find(
                  (parent) => String(parent.id) === String(row.parentId),
                )
              : null;
            if (parent) parent.childList.push(row);
            else roots.push(row);
          }
          data = repo.page("opusClassify", input, roots);
          break;
        }
        case "opus/getCurrentLogin":
        case "opus/getCurrentLoginMin":
          data = repo.page("opus", input);
          break;
        case "opus/getCurrentLoginTotal":
          data = repo.page("opus", input).total;
          break;
        case "opus/add":
          data = repo.upsert("opus", {
            name: "未命名作品",
            title: "",
            coverUrl: "",
            opusDetailsInfos: [],
            opusClassifyInfo: [],
            isOpen: 0,
            pageView: 0,
            isTop: 0,
            type: 0,
            ...input,
            collectionId: input.collectionId ?? 1,
          });
          break;
        case "opus/top": {
          const old = repo
            .rows("opus")
            .find((row) => String(row.id) === String(input.id));
          data = repo.upsert("opus", {
            ...old,
            ...input,
            isTop: input.isTop ?? (old?.isTop ? 0 : 1),
          });
          break;
        }
        case "selectPhoto/statusTotal":
          data = [1, 2, 3, 4, 5].map((status) => ({
            status,
            number: repo
              .rows("selectPhoto")
              .filter((row) => row.status === status).length,
            total: repo
              .rows("selectPhoto")
              .filter((row) => row.status === status).length,
          }));
          break;
        case "selectPhoto/pageListV2": {
          const filter = input.param ?? input;
          const query = String(filter.nameOrShowId ?? "").toLowerCase();
          const rows = repo
            .rows("selectPhoto")
            .map((row) => projectInfo(row.id)!)
            .filter(
              (row) =>
                !query ||
                [row.name, row.phone, row.contact, row.showId].some((value) =>
                  String(value ?? "")
                    .toLowerCase()
                    .includes(query),
                ),
            );
          rows.sort((a, b) =>
            String(
              Number(filter.sortType) === 1 ? b.createTime : b.updateTime,
            ).localeCompare(
              String(
                Number(filter.sortType) === 1 ? a.createTime : a.updateTime,
              ),
            ),
          );
          data = repo.page("selectPhoto", input, rows);
          break;
        }
        case "opus/classifySort":
          for (const item of input.items ?? []) {
            const row = repo
              .rows("opus")
              .find((row) => String(row.id) === String(item.id));
            const association = row?.opusClassifyInfo?.find(
              (link: Row) =>
                String(link.classifyId ?? link.id) === String(item.classifyId),
            );
            if (association) association.orderNumber = item.orderNumber;
          }
          repo.save();
          data = true;
          break;
        case "selectPhoto/getByIdPage": {
          const details = repo
            .rows("selectPhotoDetail")
            .filter(
              (row) =>
                String(row.selectPhotoId) === String(input.id) &&
                (Number(input.type) === 1
                  ? row.isSelected === true || row.isSelected === 1
                  : Number(row.type) === Number(input.type ?? 0)),
            );
          const project = repo
            .rows("selectPhoto")
            .find((row) => String(row.id) === String(input.id));
          const sort = Number(project?.sortSetting ?? 0);
          details.sort((a, b) => {
            const order =
              sort === 1
                ? String(a.name).localeCompare(String(b.name), "zh-CN", {
                    numeric: true,
                  })
                : sort === 2
                  ? String(a.shootingTime ?? "").localeCompare(
                      String(b.shootingTime ?? ""),
                    )
                  : Number(a.id) - Number(b.id);
            return (
              (Number(project?.sortType) === 1 ? -1 : 1) *
              (order || Number(a.id) - Number(b.id))
            );
          });
          data = repo.page(
            "selectPhotoDetail",
            { pageIndex: input.pageIndex, pageSize: input.pageSize },
            details,
          );
          break;
        }
        case "selectPhoto/getByIdV2":
        case "selectPhoto/getById":
          data = projectInfo(input.id) ?? {
            id: input.id,
            name: "",
            status: 1,
            selectPhotoDetails: [],
            selectPhotoDetailInfos: [],
            originalCount: 0,
            retouchedCount: 0,
          };
          break;
        case "selectPhoto/add":
          data = repo.upsert("selectPhoto", {
            status: 1,
            originalCount: 0,
            retouchedCount: 0,
            selectPhotoDetails: [],
            selectPhotoDetailInfos: [],
            ...input,
          }).id;
          break;
        case "selectPhoto/uploadSelectPhotoDetail": {
          data = (
            input.items ??
            input.details ??
            input.selectPhotoDetails ?? [input]
          ).map((row: Row) => {
            const previous =
              row.picUrl &&
              repo
                .rows("selectPhotoDetail")
                .find(
                  (item) =>
                    String(item.selectPhotoId) === String(row.selectPhotoId) &&
                    item.picUrl === row.picUrl &&
                    Number(item.type) === Number(row.type),
                );
            return repo.upsert("selectPhotoDetail", {
              ...row,
              id: previous?.id ?? row.id,
            }).id;
          });
          break;
        }
        case "selectPhoto/batchRemoveDetail":
          repo.remove("selectPhotoDetail", input.ids ?? []);
          data = true;
          break;
        case "selectPhoto/updateShootingTime":
          for (const row of input.items ?? []) {
            const previous = repo
              .rows("selectPhotoDetail")
              .find((item) => String(item.id) === String(row.id));
            if (previous)
              repo.upsert("selectPhotoDetail", {
                ...previous,
                shootingTime: row.shootingTime,
              });
          }
          data = true;
          break;
        case "selectPhoto/remove": {
          const ids = input.ids ?? [input.id];
          const details = repo
            .rows("selectPhotoDetail")
            .filter((row) =>
              ids.some(
                (id: unknown) => String(id) === String(row.selectPhotoId),
              ),
            )
            .map((row) => row.id);
          repo.remove("selectPhotoDetail", details);
          repo.remove("selectPhoto", ids);
          data = true;
          break;
        }
        case "selectPhoto/queryTriggerProtect":
          data = {
            triggerProtect: !!repo
              .rows("selectPhoto")
              .find((row) => String(row.id) === String(input.id))
              ?.triggerProtect,
          };
          break;
        case "selectPhoto/updateTriggerProtect":
          data = repo.upsert("selectPhoto", input);
          break;
        case "schedule/list": {
          const filter = input.param ?? input;
          data = repo
            .rows("schedule")
            .filter((row) => {
              if (
                filter.userCustomerId &&
                String(row.userCustomerId) !== String(filter.userCustomerId) &&
                !(row.userCustomerInfos ?? []).some(
                  (customer: Row) =>
                    String(customer.id) === String(filter.userCustomerId),
                )
              )
                return false;
              if (
                filter.isPending != null &&
                Number(row.isPending) !== Number(filter.isPending)
              )
                return false;
              if (
                filter.nameOrPhone &&
                !(row.userCustomerInfos ?? []).some((customer: Row) =>
                  [customer.name, customer.phone].some((value) =>
                    String(value ?? "").includes(filter.nameOrPhone),
                  ),
                )
              )
                return false;
              const start = filter.startTime ?? filter.startDateStr;
              const end = filter.endTime ?? filter.endDateStr;
              if (start && (!row.startTime || row.startTime < start))
                return false;
              if (end && (!row.startTime || row.startTime > end)) return false;
              return true;
            })
            .map((row) => ({
              ...row,
              customerName:
                row.userCustomerInfos
                  ?.map((customer: Row) => customer.name)
                  .filter(Boolean)
                  .join("、") ||
                row.customerName ||
                "",
              phone: row.userCustomerInfos?.[0]?.phone ?? row.phone ?? "",
            }));
          break;
        }
        case "schedule/getScheduleTotal":
          data = {
            total: repo.rows("schedule").length,
            pendingTotal: repo
              .rows("schedule")
              .filter((row) => Number(row.isPending) === 1).length,
            todo: repo
              .rows("schedule")
              .filter((row) => Number(row.status ?? 0) === 0).length,
            completed: repo
              .rows("schedule")
              .filter((row) => Number(row.status) === 1).length,
          };
          break;
        case "scheduleSetting/getCurrentLogin":
          data = setting("schedule", {
            id: 1,
            isOpen: 1,
            startTime: "09:00",
            endTime: "18:00",
            sessionInfos: [],
            weekSettings: [],
            cusSessions: [],
            scheduleSettingDetails: [],
          });
          break;
        case "scheduleSetting/add":
        case "scheduleSetting/edit":
          data = writeSetting("schedule", input);
          break;
        case "scheduleSetting/addCusSession":
        case "scheduleSetting/editCusSession":
        case "scheduleSetting/removeCusSession": {
          const current = setting("schedule", { id: 1 });
          let sessions: Row[] = current.cusSessions ?? [];
          if (action === "removeCusSession")
            sessions = sessions.filter(
              (row) => String(row.id) !== String(input.id),
            );
          else {
            const id =
              input.id ??
              Math.max(0, ...sessions.map((row) => Number(row.id))) + 1;
            const previous = sessions.find(
              (row) => String(row.id) === String(id),
            );
            sessions = [
              ...sessions.filter((row) => String(row.id) !== String(id)),
              { ...previous, ...input, id },
            ];
          }
          data = writeSetting("schedule", {
            ...current,
            cusSessions: sessions,
          });
          break;
        }
        case "scheduleSetting/setSpecifyDate":
          data = writeSetting("schedule", {
            effectType: Number(input.type),
            [Number(input.type) === 1 ? "openStartDate" : "closeStartDate"]:
              input.startDate,
            [Number(input.type) === 1 ? "openEndDate" : "closeEndDate"]:
              input.endDate,
            specifyDateUpdateTime: new Date().toISOString(),
          });
          break;
        case "scheduleTodaySetting/list":
          data = repo.rows("scheduleTodaySetting");
          break;
        case "onlineBooking/getDateBookingSession":
          data = [];
          break;
        case "onlineBooking/getTodoConfirmTotal":
          data = repo
            .rows("onlineBooking")
            .filter((row) => Number(row.status) === 1).length;
          break;
        case "onlineBooking/pageList":
          data = repo.page("onlineBooking", input);
          break;
        case "userCustomer/getCurrentLogin":
          data = repo.page("userCustomer", input);
          break;
        case "servicePackage/pageList":
          data = repo.page("servicePackage", input);
          break;
        case "servicePackage/list":
          data = repo.rows("servicePackage");
          break;
        case "servicePackageClassify/list":
          data = repo.rows("servicePackageClassify");
          break;
        case "scheduleType/list":
          data = repo.rows("scheduleType");
          break;
        case "selectPhotoPreset/list":
          data = repo.rows("selectPhotoPreset");
          break;
        case "userCustomerChannelSet/getCurrentLogin":
          data = repo.page("userCustomerChannelSet", input);
          break;
        case "userCustomerLevelSet/list":
          data = repo.rows("userCustomerLevelSet");
          break;
        default:
          if (
            table in repo.state.tables ||
            ["staff", "selectPhotoDetail", "scheduleTodaySetting"].includes(
              table,
            )
          ) {
            const payload = input.param ?? input;
            if (
              /^(add|edit|editV2|updateStatus|updateShootingTime|updateSortSetting)$/.test(
                action,
              )
            ) {
              data = repo.upsert(table, payload);
            } else if (/^(remove|batchRemoveDetail)$/.test(action)) {
              repo.remove(table, input.ids ?? [input.id]);
              data = true;
            } else if (action === "getById") {
              data =
                repo
                  .rows(table)
                  .find((row) => String(row.id) === String(input.id)) ?? null;
            } else if (action === "setDefault") {
              for (const row of repo.rows(table))
                row.isDefault = String(row.id) === String(input.id) ? 0 : 1;
              repo.save();
              data = true;
            } else if (/sort/i.test(action)) {
              const order = input.items ?? input.ids ?? [];
              for (const [i, value] of order.entries()) {
                const row = repo
                  .rows(table)
                  .find((row) => String(row.id) === String(value.id ?? value));
                if (row) {
                  if (typeof value === "object") Object.assign(row, value);
                  row.sort = i;
                }
              }
              repo.rows(table).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
              repo.save();
              data = true;
            } else if (/list|getCurrentLogin/i.test(action)) {
              data =
                LIST_TABLES.has(table) && action === "list"
                  ? repo.rows(table)
                  : repo.page(table, input);
            } else {
              throw new Error(`本地数据操作暂未实现：/${path}`);
            }
          } else {
            throw new Error(`后端尚未接入：/${path}`);
          }
      }
      return {
        code: 200,
        data: JSON.parse(JSON.stringify(data ?? null)),
        msg: "操作成功",
      };
    } catch (error) {
      throw new ContractError(
        error instanceof Error ? error.message : String(error),
      );
    }
  };
}
