import test from 'node:test';
import assert from 'node:assert/strict';
import {orderedWorks,recentlyUpdatedWorks} from '../../src/domain/work-order.ts';

test('更新时间排序使用实际编辑时间，保留置顶优先、旧日期回退和同时间稳定顺序',()=>{
  const works=[
    {id:'old-edited',date:'2020-01-01',updatedAt:'2026-11-06T01:00:00Z',categoryOrder:{portrait:3}},
    {id:'new',date:'2026-11-05',updatedAt:'2026-11-05T08:00:00Z',categoryOrder:{portrait:1}},
    {id:'pin',date:'2010-01-01',pinned:true},
    {id:'legacy',date:'2026-11-04'},
    {id:'invalid',date:'invalid'},
    {id:'missing'},
  ];
  const before=structuredClone(works),custom=orderedWorks(works,'portrait');
  assert.deepEqual(recentlyUpdatedWorks(custom).map(work=>work.id),['pin','old-edited','new','legacy','invalid','missing']);
  assert.deepEqual(works,before);assert.deepEqual(custom.map(work=>work.id),orderedWorks(works,'portrait').map(work=>work.id));
});
