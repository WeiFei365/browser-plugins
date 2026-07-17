// ==UserScript==
// @name         FX完美网页打印
// @namespace    http://tampermonkey.net/
// @version      2026.07.17
// @description  减少打印跨页时正文被错误分割；通知打印前修改网页，如：删除广告、侧栏、浮动元素等；
// @author       wf365
// @match        *://*/*
// @require      https://code.jquery.com/jquery-2.1.4.min.js
// @license      MIT
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_notification
// ==/UserScript==

/**
 * 参考资料-GreaseSpot 开发指南：https://wiki.greasespot.net/Main_Page
 * 参考资料-Tampermonkey API文档：https://www.tampermonkey.net/documentation.php
 * 参考资料-插件市场：https://greasyfork.org/zh-CN
 */

(function (unsafeWindow) {
  console.log(`[FX]初始化：unsafeWindow 检测 ${typeof unsafeWindow}`);
  // GM_notification({
  //   text: '打印脚本已加载！',
  //   title: '恭喜',
  // });

  function showTreeNode($tree, $target, $parent, $modal, deleteDoms, backDoms) {
    // 树节点
    const $node = unsafeWindow.document.createElement('div');
    $tree.append($node);
    $node.style = `
      padding: 6px;
      border-radius: 6px;
      border: 2px solid #f0f0f0;
      margin-bottom: 6px;
      display: flex;
      align-items: center;`;
    // 预览文本
    const $text = unsafeWindow.document.createElement('span');
    $node.append($text);
    $text.style = `
      cursor: pointer;`;
    const { textContent } = $target;
    $text.textContent = $target.textContent.substring(0, 10);
    if (textContent.length > 20) {
      $text.textContent = `${textContent.substring(0, 20)}......(${textContent.length})`;
    } else if (!textContent) {
      $text.textContent = 'null';
    }
    $text.addEventListener('click', () => {
      $tree.remove();
      backDoms.push($parent);
      showTreeList($target, $modal, deleteDoms, backDoms);
    });
    // 操作按钮组
    const $btns = unsafeWindow.document.createElement('div');
    $node.append($btns);
    $btns.style = `
      flex: 1 1 auto;
      text-align: right;`;
    // 选中/取消
    const $select = unsafeWindow.document.createElement('button');
    $btns.append($select);
    $select.style = `
      color: #fff;
      padding: 3px 6px;
      border-radius: 6px;
      background-color: #62abf5;`;
    $select.textContent = '删除';
    $select.addEventListener('click', () => {
      const ix = deleteDoms.findIndex(dd => dd === $target);
      if (ix === -1) {
        $select.textContent = '取消';
        deleteDoms.push($target);
        $node.style.background = 'rgb(255, 242, 240)';
      } else {
        $select.textContent = '删除';
        deleteDoms.splice(ix, 1);
        $node.style.background = '#fff';
      }
    });
    // 初始状态
    if (deleteDoms.find(dd => dd === $target)) {
      $node.style.background = 'rgb(255, 242, 240)';
    }
  }

  function showTreeList($parent, $modal, deleteDoms, backDoms) {
    const { children } = $parent;
    // DOM 树容器
    const $tree = unsafeWindow.document.createElement('div');
    $modal.append($tree);
    $tree.style = `
      height: 100%;
      overflow: auto;
      padding-top: 10px;`;
    const notNeeds = [];
    for (let idx = 0; idx < children.length; idx++) {
      const ele = children[idx];
      // 不必要 DOM
      if (['SCRIPT', 'LINK'].indexOf(ele.nodeName) !== -1) {
        notNeeds.push(ele);
        continue;
      }
      if ($modal === ele) {
        continue;
      }
      // 树节点
      showTreeNode($tree, ele, $parent, $modal, deleteDoms, backDoms);
    }
    notNeeds.forEach(dd => dd.remove());
  }

  // 弹窗显示 DOM 树
  function showTreeModal() {
    const deleteDoms = [];
    const backDoms = [];
    // 弹窗
    const $modal = unsafeWindow.document.createElement('div');
    unsafeWindow.document.body.append($modal);
    $modal.style = `
      position: fixed;
      top: 10%;
      left: 10%;
      right: 10%;
      bottom: 10%;
      opacity: 0.9;
      z-index: 999999;
      padding: 40px 10px 10px;
      font-size: 20px;
      border-radius: 6px;
      background-color: #fff;
      box-shadow: 0 0 5px #ffc000;`;
    // 顶部导航
    const $menu = unsafeWindow.document.createElement('div');
    $modal.append($menu);
    $menu.style = `
      position: fixed;
      top: 10%;
      left: 10%;
      right: 10%;
      z-index: 999999;
      border-radius: 6px;
      background-color: #f0f0f0;
      display: flex;
      align-items: center;
      justify-content: space-between;`;
    // 应用保存按钮
    const $apply = unsafeWindow.document.createElement('button');
    $menu.append($apply);
    $apply.style = `
      color: #fff;
      padding: 6px;
      min-width: 80px;
      border-radius: 6px;
      background-color: #ff4d4f;`;
    $apply.textContent = '应用';
    $apply.addEventListener('click', () => {
      deleteDoms.forEach(dd => dd.remove());
      addGlobalBtn();
      $modal.remove();
    });
    // 透明按钮
    const $opacity = unsafeWindow.document.createElement('button');
    $menu.append($opacity);
    $opacity.style = `
      color: #333;
      padding: 6px;
      min-width: 80px;
      border-radius: 6px;
      background-color: #fafafa;`;
    $opacity.textContent = '透明';
    $opacity.addEventListener('click', () => {
      $modal.style.opacity = +$modal.style.opacity > 0.5 ? 0.1 : 0.9;
    });
    // 返回按钮
    const $back = unsafeWindow.document.createElement('button');
    $menu.append($back);
    $back.style = `
      color: #fff;
      padding: 6px;
      min-width: 80px;
      border-radius: 6px;
      background-color: #62abf5;`;
    $back.textContent = '上一级';
    $back.addEventListener('click', () => {
      const $prev = backDoms.pop();
      if ($prev) {
        // 上一级
        const { children } = $modal;
        for (let idx = 0; idx < children.length; idx++) {
          const ele = children[idx];
          if (ele !== $menu) {
            // 清空树
            ele.remove();
            idx--;
          }
        }
        showTreeList($prev, $modal, deleteDoms, backDoms);
      } else {
        // 取消 & 关闭
        addGlobalBtn();
        $modal.remove();
      }
    });
    // 展示 DOM 树
    showTreeList(unsafeWindow.document.body, $modal, deleteDoms, backDoms);
  }
  
  // 【真实环境】注入全局按钮
  function addGlobalBtn() {
    console.log(`[FX]注入全局按钮；`);
    const $btn = unsafeWindow.document.createElement('button');
    unsafeWindow.document.body.append($btn);
    $btn.style = `
      position: fixed;
      right: 10%;
      bottom: 30%;
      z-index: 999999;
      padding: 6px;
      font-size: 30px;
      border-radius: 50%;
      background-color: #fff;
      box-shadow: 0 0 5px #ffc000;
      text-align: center;
      opacity: 1;
      line-height: 30px;
      height: 42px;
      width: 42px;`;
    $btn.textContent = '层';
    $btn.setAttribute('id', 'fx_btn_global');
    $btn.addEventListener('click', () => {
      showTreeModal();
      $btn.remove();
    });
  }
  function addPrintBtn() {
    console.log(`[FX]注入打印按钮；`);
    const $btn = unsafeWindow.document.createElement('button');
    unsafeWindow.document.body.append($btn);
    $btn.style = `
      position: fixed;
      right: 10%;
      bottom: 10%;
      z-index: 999999;
      padding: 6px;
      font-size: 30px;
      border-radius: 50%;
      background-color: #fff;
      box-shadow: 0 0 5px #ffc000;
      text-align: center;
      opacity: 1;
      line-height: 30px;
      height: 42px;
      width: 42px;`;
    $btn.textContent = '印';
    $btn.addEventListener('click', () => {
      const opacity = +$btn.style.opacity;
      $btn.style.opacity = opacity === 1 ? '0.1' : '1';
      $btn.textContent = opacity === 1 ? '' : '印';
      const $global = document.getElementById('fx_btn_global');
      if ($global) {
        $global.style.opacity = opacity === 1 ? '0.1' : '1';
        $global.textContent = opacity === 1 ? '' : '层';
      }
      if (opacity === 1) {
        unsafeWindow.print();
      }
    });
  }

  console.log(`[FX]开始启动；`);
  // 【真实环境】添加页面按钮，支持用户手动触发页面编辑，非原生 document 而是 https://wiki.greasespot.net/Greasemonkey_Manual:Environment
  setTimeout(() => {
    addGlobalBtn();
    addPrintBtn();
    console.log(`[FX]启动完成；`);
  }, 1000);

})(unsafeWindow || window);
