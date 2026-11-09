// 保持同一个原生节点，只在长按拖动期间阻止普通页面滑动。
Component({
  options: {virtualHost: true},
  properties: {dragging: Boolean},
  methods: {stopMove() {}},
});
