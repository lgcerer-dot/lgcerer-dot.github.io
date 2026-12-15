// 互動元件：熱點圖解、分頁、比較篩選、測驗、檢核清單
document.addEventListener('DOMContentLoaded',()=>{
  // 熱點圖解：[data-hotspots] 內的 [data-spot] 點擊後顯示對應 [data-info]
  document.querySelectorAll('[data-hotspots]').forEach(box=>{
    const panel=box.querySelector('.hs-panel');
    box.querySelectorAll('[data-spot]').forEach(s=>{
      const act=()=>{
        box.querySelectorAll('[data-spot]').forEach(x=>x.classList.remove('on'));
        s.classList.add('on');
        const tpl=box.querySelector(`[data-info="${s.dataset.spot}"]`);
        panel.innerHTML=tpl?tpl.innerHTML:'';
      };
      s.addEventListener('click',act);
      s.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act();}});
      s.setAttribute('tabindex','0');s.setAttribute('role','button');
    });
  });
  // 分頁
  document.querySelectorAll('.tabs').forEach(t=>{
    const btns=t.querySelectorAll('.tab-btns button'),panes=t.querySelectorAll('.tab-pane');
    btns.forEach((b,i)=>b.addEventListener('click',()=>{
      btns.forEach(x=>x.classList.remove('on'));panes.forEach(x=>x.classList.remove('on'));
      b.classList.add('on');panes[i].classList.add('on');
    }));
  });
  // 比較篩選：按鈕 data-filter 對應卡片 data-tags
  document.querySelectorAll('.filter').forEach(f=>{
    const btns=f.querySelectorAll('.filter-btns button'),cards=f.querySelectorAll('.filter-card');
    btns.forEach(b=>b.addEventListener('click',()=>{
      btns.forEach(x=>x.classList.remove('on'));b.classList.add('on');
      const k=b.dataset.filter;
      cards.forEach(c=>c.classList.toggle('dim',k!=='all'&&!c.dataset.tags.split(' ').includes(k)));
    }));
  });
  // 測驗
  document.querySelectorAll('.quiz').forEach(q=>{
    const qs=q.querySelectorAll('.q');let score=0,done=0;
    const res=q.querySelector('.quiz-result');
    qs.forEach(item=>{
      item.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
        if(item.classList.contains('answered'))return;
        item.classList.add('answered');done++;
        const ok=b.dataset.correct==='1';if(ok)score++;
        b.classList.add(ok?'right':'wrong');
        item.querySelector('[data-correct="1"]').classList.add('right');
        item.querySelector('.explain').hidden=false;
        if(done===qs.length&&res)res.textContent=`您答對 ${score} / ${qs.length} 題！`;
      }));
    });
  });
  // 檢核清單
  document.querySelectorAll('.checklist').forEach(c=>{
    const boxes=c.querySelectorAll('input[type=checkbox]'),out=c.querySelector('.check-count');
    const upd=()=>{if(out)out.textContent=`已完成 ${[...boxes].filter(b=>b.checked).length} / ${boxes.length}`;};
    boxes.forEach(b=>b.addEventListener('change',upd));upd();
  });
});
