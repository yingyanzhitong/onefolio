const kind = {
  1: 'home',
  2: 'works',
  3: 'about',
  4: 'services'
};
function work(w) {
  return {
    collectionId: w.collectionId ? String(w.collectionId) : undefined,
    id: String(w.id),
    name: w.name,
    cover: w.coverUrl,
    cutCover: w.cutUrl || '',
    coverAspectRatio: w.coverAspectRatio || undefined,
    picTotal: w.picTotal,
    onlyHaveVideo: Boolean(w.onlyHaveVideo),
    categoryId: String(w.opusClassifyInfo?.[0]?.classifyId || ''),
    categoryIds: (w.opusClassifyInfo || []).map(c => String(c.classifyId)),
    categoryNames: (w.opusClassifyInfo || []).map(c => c.opusClassifyName),
    images: (w.opusDetailsInfos || []).filter(d => d.type === 0).map(d => d.url),
    videoUrl: (w.opusDetailsInfos || []).find(d => d.type === 1)?.url || '',
    description: w.describe || ''
  };
}
function category(c) {
  return {
    collectionId: c.collectionId ? String(c.collectionId) : undefined,
    id: String(c.id),
    name: c.name,
    cover: c.picUrl || '',
    children: (c.childList || []).filter(c => c.isOpen !== 1).map(category)
  };
}
export function referenceHome(c, id = `reference-${c.actualTemplateId}`) {
  const r = c.responses,
    p = r['/user/showByUserId'],
    h = p.homeInfo,
    config = r['/config/queryUserOpusDisplayConfig'] || {};
  const info = p.homeCoverVideoVo || {},
    article = p.imageTextInfo || {};
  const home = {
    id,
    templateId: c.actualTemplateId,
    name: h.name,
    synopsis: h.synopsis || '',
    logo: h.logoUrl || '',
    covers: (info.homeCoverInfos || []).map(i => i.url),
    coverVideo: p.homeCoverShowType?.configValue === '2' ? info.homeVideoV2?.url || '' : '',
    videoUrl: p.homeVideoConfigVo?.isPublic ? p.homeVideoConfigVo.videoUrl || '' : '',
    videoPoster: p.homeVideoConfigVo?.videoCoverUrl || '',
    phone: h.contactMobile || '',
    wechat: h.wechatNumber || '',
    qrCode: h.wechatQrCodeUrl || '',
    address: h.address || '',
    latitude: h.lat ? Number(h.lat) : null,
    longitude: h.lon ? Number(h.lon) : null,
    district: h.regionName || '',
    douyinQr: h.dyUrl || '',
    redbookQr: h.redBookPicUrl || '',
    finderUserName: h.sphId || '',
    memberStatus: p.memberStatus,
    brandIntroduction: {
      cover: article.coverImage || article.coverUrl ? `${article.coverImage || article.coverUrl}?imageView2/1/w/600/h/400/q/85` : '',
      title: article.title || '',
      subtitle: article.subtitle || ''
    },
    categories: ((c.actualTemplateId === 5 ? r['/opusClassify/pageList']?.items : r['/opusClassify/list']) || []).filter(c => c.isOpen !== 1).map(category),
    works: (r['/opus/pageList']?.items || []).map(work),
    serviceCategories: (r['/servicePackageClassify/list'] || []).map(category),
    bookingEnabled: p.onlineBooking === 1,
    services: (r['/servicePackage/pageList']?.items || []).map(s => ({
      id: String(s.id),
      name: s.name,
      categoryId: s.classifyId ? String(s.classifyId) : '',
      categoryIds: (s.classifyRels || []).map(c => String(c.classifyId)),
      amount: s.amount === null ? null : Number(s.amount),
      deposit: s.deposit == null ? null : Number(s.deposit),
      description: s.serviceDetails || '',
      tips: s.tips || '',
      images: (s.servicePackagePics || []).map(p => p.url),
      imageSavingAllowed: s.isAllowSave === 0,
      serviceParameters: s.serviceParam ? JSON.parse(s.serviceParam) : undefined,
      cover: ((s.servicePackagePics || []).find(p => p.isCover === 1) || (s.servicePackagePics || [])[0])?.url || ''
    })),
    showWorkNames: Number(p.opusShowPosition) !== 2,
    workTitle: p.navigationMenuList?.find(m => m.menuType === 2 && m.isFixed === 0)?.name || '作品',
    serviceTitle: p.navigationMenuList?.find(m => m.menuType === 4)?.name || '套餐',
    showAllCategories: p.opusClassifyShowAll?.configValue !== '1',
    previewWorkLimit: r['/member/getUserMember']?.memberStatus === 2 ? 8 : 3,
    workDisplay: {
      classifyStyle: Number(config.classifyStyle) || 0,
      layoutType: Number(config.layoutType) || 0,
      opusShowPosition: Number(config.opusShowPosition) || 0,
      hideAll: config.opusClassifyShowAll === '1'
    },
    menus: (p.navigationMenuList || []).filter(m => m.isEnabled === 0 && kind[m.menuType]).map(m => ({
      kind: kind[m.menuType],
      name: m.name,
      jump: Boolean(m.isJump)
    }))
  };
  let workMenu = 0;
  home.menus = home.menus.map((m, index) => {
    const original = p.navigationMenuList.filter(m => m.isEnabled === 0 && kind[m.menuType])[index];
    const n = m.kind === 'works' ? workMenu++ : 0;
    return {
      ...m,
      id: String(original.id),
      fixed: original.isFixed === 0,
      collectionId: original.collectionId ? String(original.collectionId) : undefined,
      ...(m.kind === 'works' && n > 0 ? {
        icon: `/static/navigator/menu${n}.png`,
        selectedIcon: `/static/navigator/menu${n}-active.png`
      } : {})
    };
  });
  return home;
}
