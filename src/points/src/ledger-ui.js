export function ledgerUI(host,mode,directory){
 const P=window.Points,E=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),N=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:0}),T=t=>new Date(t).toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}),D=t=>t?P.day(t):'永久',name=id=>directory().find(a=>a.id===id)?.name||(id==='DEMO001'?'演示客户甲':'—');
 if(mode!=='pool'){const demo=directory().find(a=>/^DEMO0*1$/.test(a.id));P.ensureExpiryDemo(demo?.id||'DEMO001',demo?.name||'演示客户甲');}
 let tab=mode==='pool'?'pool':'acquire',start=P.day(Date.now()).slice(0,7)+'-01',end=P.day(Date.now()),q='',method='',poolTab='pending',quickRange='this';
 const methods=['酒店','签证','机票','餐厅','快速通关','高尔夫球','其他','垫付还款','积分逾期','手动扣除'];
 const way=f=>f.type==='到期退回'?'积分逾期':(f.method||'未记录').replace(/消费$/,'').replace('代垫还款','垫付还款');
 const table=(heads,rows,raw=false)=>`<div class="table-wrap"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${raw?x:E(x)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${heads.length}">暂无记录</td></tr>`}</tbody></table></div>`;
 function csv(heads,rows,title){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+[heads,...rows].map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""').replace(/^([=+@-])/,'\t$1')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=title+'.csv';a.click();URL.revokeObjectURL(a.href)}
 function range(key){let d=new Date();end=P.day(d);if(key==='all'){start=end='';return}if(key==='last'){d=new Date(end.slice(0,7)+'-01T12:00:00+08:00');d.setDate(0);end=P.day(d)}if(key==='three')d.setMonth(d.getMonth()-2);start=P.day(d).slice(0,7)+'-01'}
 const quick=()=>`<div class="setting-actions">${[['this','本月'],['last','上月'],['three','近3个月'],['all','全部']].map(([k,v])=>`<button type="button" data-range="${k}">${v}</button>`).join('')}</div>`;
 const inDate=t=>(!start||P.day(t)>=start)&&(!end||P.day(t)<=end);
 function dialog(title,body,save){const d=document.createElement('dialog');d.className='points-list-detail';d.setAttribute('aria-label',title);d.innerHTML=`<form><header class="points-detail-head"><h2>${E(title)}</h2></header><div class="points-detail-body"><p role="alert" class="point-error"></p>${body}${save?'<label>操作人密码<input name="op" type="password" required></label><label>确认人密码<input name="cf" type="password" required></label>':''}</div><footer class="points-detail-foot"><button type="button">关闭</button>${save?'<button class="primary">确认</button>':''}</footer></form>`;document.body.append(d);d.querySelector('button[type=button]').onclick=()=>d.close();d.onclose=()=>d.remove();d.querySelector('form').onsubmit=e=>{e.preventDefault();try{const f=e.target;if(f.op?.value===f.cf?.value)throw Error('操作人密码与确认人密码不可相同');save(f);d.close();render()}catch(e){d.querySelector('[role=alert]').textContent=e.message}};const headClose=document.createElement('button');headClose.type='button';headClose.className='points-dialog-head-close';headClose.textContent='关闭';headClose.onclick=()=>d.close();d.querySelector('.points-detail-head').append(headClose);d.showModal();return d}
 function poolAdjust(sign){
 const d=dialog(sign>0?'新增积分':'扣除积分',
 '<p class="point-adjust-note">提交后待财务审核，通过后才变更公司总积分。</p><div class="pool-adjust-summary"><span>当前公司总积分</span><strong>'+N(P.snapshot().pool)+'</strong></div><div class="pool-adjust-fields"><label>积分数量*<input name="amount" type="number" min="1" step="1" placeholder="请输入积分数量" required></label><label>对应日期 *<input name="date" type="date" required></label></div><label>原因 *<textarea name="reason" rows="3" placeholder="请填写本次'+(sign>0?'新增':'扣除')+'原因" required></textarea>',
 f=>P.finance(sign*Number(f.amount.value),f.reason.value,f.date.value,'演示操作员','演示确认人'));
 d.classList.add('point-adjust-dialog','pool-adjust-dialog');
 const body=d.querySelector('.points-detail-body'),auth=document.createElement('div');auth.className='point-adjust-auth';
 ['op','cf'].forEach(k=>{const label=d.querySelector('[name='+k+']').closest('label');label.firstChild.textContent=k==='op'?'操作人密码 *':'确认人密码 *';auth.append(label)});body.append(auth);
 d.querySelector('button[type=button]').textContent='取消';
 }
 function adjust(id,sign){
 const info='<p class="point-adjust-note">户口号 '+E(id)+' · 户口名 '+E(name(id))+' · 当前剩余 '+N(P.balance(id))+'。客户积分与公司总积分同步等额减少；扣除记入兑换列表，方式为「手动扣除」。积分逾期由系统自动处理，不在此操作。</p>';
 const amount='<label>积分数量*<input name="amount" type="number" min="1" step="1" required></label>';
 const options=[...new Set([id,...directory().map(a=>a.id)])].map(a=>'<option value="'+E(a)+'" '+(a===id?'selected':'')+'>'+E(a)+' '+E(name(a))+'</option>').join('');
 const d=dialog(sign>0?'手动添加积分':'手动扣除',(sign<0?info:'')+amount+(sign>0?'<p class="point-adjust-note">客户积分与公司总积分同步等额增加，记入获取列表，获取原因为「手动添加」。</p><label>户口 *<select name="account" required>'+options+'</select></label>':'')+'<label>备注 *<textarea name="reason" rows="3" required></textarea></label>',f=>P.manual(sign>0?f.elements.account.value:id,sign*Number(f.amount.value),f.reason.value,'演示操作员','演示确认人'));
 d.classList.add('point-adjust-dialog');
 const body=d.querySelector('.points-detail-body'),auth=document.createElement('div');auth.className='point-adjust-auth';
 ['op','cf'].forEach(k=>{const label=d.querySelector('[name='+k+']').closest('label');label.firstChild.textContent=k==='op'?'操作人密码 *':'确认人密码 *';auth.append(label)});body.append(auth);
 d.querySelector('button[type=button]').textContent='取消';
 }
 function details(id){
 const d=dialog('积分详情 · 户口号 '+id+' · 户口名 '+name(id),'<div id="account-flows"></div>');d.classList.add('account-points-dialog');d.querySelector('.points-dialog-head-close')?.remove();
 const head=d.querySelector('.points-detail-head'),actions=document.createElement('div');actions.className='account-detail-actions';
 const exportButton=document.createElement('button');exportButton.type='button';exportButton.textContent='汇出';
 const close=d.querySelector('button[type=button]');actions.append(exportButton,close);head.append(actions);d.querySelector('.points-detail-foot').remove();
 let lo=P.day(Date.now()).slice(0,7)+'-01',hi=P.day(Date.now()),active='this';
 function draw(){
 const rows=P.snapshot().flows.filter(f=>f.place==='客户持有'&&f.account===id&&(!lo||P.day(f.time)>=lo)&&(!hi||P.day(f.time)<=hi)).sort((a,b)=>b.time.localeCompare(a.time)).map(f=>[f.no,f.type==='兑换'?way(f):f.type==='到期退回'?'积分逾期':f.type,f.amount,f.reason||'—',T(f.time),f.operator||'—']);
 const h=['单号','类型','金额','备注','创建时间','操作人'],box=d.querySelector('#account-flows');
 box.innerHTML='<div class="account-detail-filter"><label>日期起<input id="lo" type="date" value="'+lo+'"></label><label>至<input id="hi" type="date" value="'+hi+'"></label>'+quick()+'</div><p class="point-adjust-note">当前剩余 '+N(P.balance(id))+' · 共 '+rows.length+' 笔，按时间由新到旧</p>'+table(h,rows);
 const apply=()=>{const l=box.querySelector('#lo'),r=box.querySelector('#hi');r.setCustomValidity(l.value&&r.value&&l.value>r.value?'结束日期不能早于开始日期':'');if(!r.reportValidity())return;lo=l.value;hi=r.value;active='';draw()};
 box.querySelectorAll('input[type=date]').forEach(input=>input.onchange=apply);
 exportButton.onclick=()=>csv(h,rows,id+'积分详情');
 box.querySelectorAll('[data-range]').forEach(b=>{b.classList.toggle('active',b.dataset.range===active);b.onclick=()=>{const old=[start,end];range(b.dataset.range);[lo,hi]=[start,end];[start,end]=old;active=b.dataset.range;draw()}});
 box.querySelectorAll('tbody tr').forEach((tr,i)=>{if(!rows[i])return;const n=Number(rows[i][2]);tr.cells[2].textContent=(n>0?'+':'')+N(n);tr.cells[2].className=n<0?'negative':'positive'});
 }draw();
 }
 function editExpiry(ids){
 const batches=P.snapshot().batches.filter(b=>ids.includes(b.no));
 const d=dialog(ids.length>1?'批量调整有效期':'调整有效期','<p>已选择 '+ids.length+' 条派发记录，本次涉及剩余积分 '+N(batches.reduce((n,b)=>n+b.left,0))+'。支持对同一记录反复调整有效期。仅更新期限，不恢复已使用或已逾期收回的积分，不影响同户口其他批次及默认配置。在原到期日上增加天数，直接更新原积分记录，不新增积分流水。</p>'+table(['单号','户口','派发时间','派发积分数量','本次调整积分（剩余积分）','当前到期日'],batches.map(b=>[b.no,b.account,T(b.time),N(b.amount),N(b.left),D(b.expiry)]))+'<label>有效期方式<select name="expiryMode"><option value="date">延长原到期日</option><option value="permanent">永久有效</option></select></label><label id="expiry-date-field">延长天数 *<input name="expiryDays" type="number" min="1" max="36500" step="1" placeholder="请输入延长天数" required></label><div id="expiry-extension-preview" class="muted"></div><label>调整原因 *<textarea name="reason" required rows="3"></textarea></label>',f=>f.expiryMode.value==='permanent'?P.adjustExpiry(ids,null,f.reason.value,'演示操作员','演示确认人'):P.extendExpiry(ids,Number(f.expiryDays.value),f.reason.value,'演示操作员','演示确认人'));
 d.classList.add('point-adjust-dialog','expiry-adjust-dialog');d.querySelector('[name=expiryMode]').onchange=e=>{const permanent=e.target.value==='permanent';d.querySelector('#expiry-date-field').hidden=permanent;d.querySelector('[name=expiryDays]').required=!permanent;preview()};
 const preview=()=>{const days=Number(d.querySelector('[name=expiryDays]').value),permanent=d.querySelector('[name=expiryMode]').value==='permanent';d.querySelector('#expiry-extension-preview').innerHTML=permanent?'所选积分将改为永久有效。':Number.isSafeInteger(days)&&days>0&&days<=36500?table(['单号','原到期日','延长天数','预计到期日'],batches.map(b=>[b.no,D(b.expiry),days,b.expiry?D(Date.parse(b.expiry)+days*86400000):'永久有效，无需延长'])):'以每条记录当前到期日为基础延长，批量操作分别计算。'};
 d.querySelector('[name=expiryDays]').oninput=preview;preview();
 }
 function expiryHistory(id){
 const logs=(P.snapshot().expiryChanges||[]).filter(l=>l.batch===id).reverse();
 const d=dialog('有效期调整记录 · '+id,table(['修改时间','修改前','修改后','原因','操作人','确认人'],logs.map(l=>[T(l.time),D(l.before),D(l.after),l.reason,l.operator,l.confirmer])));d.classList.add('account-points-dialog');
 }
 function companyAccountBalances(){
 let account=null;try{account=window.parent?.bookingBridge?.companyPointsAccount?.()}catch(e){}
 return `<section class="company-points-balances"><div class="company-points-balances-title"><strong>公司积分记账户口余额</strong><span>${account?E(account.id)+' / '+E(account.name):'未绑定，请在中转户中设置公司积分记账户口'}</span></div>${account?`<div class="company-points-currencies">${account.balances.map(b=>`<div><span>${E(b.currency)} 余额（万）</span><strong>${b.balance==null?'—':Number(b.balance).toFixed(4)}</strong></div>`).join('')}</div>`:''}</section>`;
 }
 function render(){const s=P.snapshot(),c=P.config(),selected=directory().find(a=>a.id.toLowerCase()===q.toLowerCase()),match=id=>!q||id.toLowerCase().includes(q.toLowerCase()),total=P.usedTotal(s);
 host.innerHTML=`<section class="points-settings">${mode==='pool'?'':'<h2>积分列表</h2>'}${mode==='pool'?`<div class="ledger-stats">${[['公司总积分',s.pool],['客户总积分',s.holding],['已使用积分',total]].map(([k,v])=>`<div><span>${k}</span><strong>${N(v)}</strong></div>`).join('')}</div><div class="setting-actions"><button id="pool-add" class="primary">新增积分</button><button id="pool-sub">扣除积分</button></div>`:`<nav class="settings-nav">${[['acquire','获取列表'],['exchange','兑换列表'],['balances','户口余额']].map(([k,v])=>`<button data-tab="${k}" class="${tab===k?'active':''}">${v}</button>`).join('')}</nav>`}<form id="query" class="expiry-list-filter"><label>统计日期起<input type="date" name="start" value="${start}"></label><label>至<input type="date" name="end" value="${end}"></label>${mode==='pool'?'':`<label>户口号<input name="q" value="${E(q)}" list="point-accounts"></label><datalist id="point-accounts">${directory().map(a=>`<option value="${E(a.id)}">${E(a.name)}</option>`).join('')}</datalist><label>户口名<input id="query-name" readonly value="${E(selected?.name||'')}"><span id="query-error" class="point-error">${q&&!selected?'未找到此户口':''}</span></label>`}${tab==='exchange'?`<label>兑换方式<select name="method"><option value="">全部方式</option>${methods.map(m=>`<option ${m===method?'selected':''}>${m}</option>`).join('')}</select></label>`:''}<button>查询</button><button type="button" id="export">汇出${mode==='pool'?'财务操作记录':''}</button></form>${quick()}<div id="content"></div></section>`;
 let heads=[],rows=[],poolExport=[],financeRecords=[];if(tab==='pool'){heads=['单号','类型','金额','对应日期','原因','创建时间','操作人','状态','审核人','审核时间','审核备注'];financeRecords=[...(s.financeRequests||[])].filter(f=>poolTab==='records'?f.status!=='待审核'&&inDate(f.reviewedAt||f.time):f.status==='待审核'&&inDate(f.time)).sort((a,b)=>(poolTab==='records'?(b.reviewedAt||b.time):(b.time)).localeCompare(poolTab==='records'?(a.reviewedAt||a.time):a.time));rows=financeRecords.map(f=>[f.no,f.amount>0?'新增积分':'扣除积分',f.amount,f.date,f.reason,T(f.time),f.operator,f.status==='已拒绝'?'已退回':f.status,f.reviewer||'—',f.reviewedAt?T(f.reviewedAt):'—',f.reviewReason||'—'])}

 if(tab==='acquire'){heads=['单号','户口号','户口名','获取原因','金额','期限','到期日','备注','创建时间','操作人'];rows=s.batches.filter(b=>match(b.account)&&inDate(b.time)).map(b=>[b.no,b.account,name(b.account),b.order==='手动添加'?'手动添加':'收工存入',b.amount,b.days===0?'永久':b.days==null?'历史保留':b.days+'天',D(b.expiry),b.reason||'',T(b.time),b.order==='手动添加'?b.operator:'—'])}
 if(tab==='exchange'){heads=['单号','户口号','户口名','兑换方式','金额','备注','创建时间','操作人'];const grouped=new Map();s.flows.filter(f=>f.place==='客户持有'&&['兑换','到期退回'].includes(f.type)&&f.amount<0&&match(f.account)&&inDate(f.time)&&(!method||way(f)===method)).forEach(f=>{const key=[f.time,f.account,f.order,f.method,f.type].join('|');const row=grouped.get(key);if(row)row[4]+=Math.abs(f.amount);else grouped.set(key,[f.no,f.account,name(f.account),way(f),Math.abs(f.amount),f.reason||'',T(f.time),f.type==='到期退回'?'系统':f.operator])});rows=[...grouped.values()].sort((a,b)=>b[6].localeCompare(a[6]))}
 const ids=[...new Set([...directory().map(a=>a.id),...s.batches.map(b=>b.account)])].filter(match);if(tab==='balances'){heads=['户口号','户口名','当前剩余','最近到期','适用期限'];rows=ids.map(id=>[id,name(id),P.balance(id),(()=>{const batches=s.batches.filter(b=>b.account===id&&b.left>0),dated=batches.filter(b=>b.expiry).sort((a,b)=>a.expiry.localeCompare(b.expiry));if(!batches.length)return '—';if(!dated.length)return '永久有效';const date=D(dated[0].expiry),amount=dated.filter(b=>D(b.expiry)===date).reduce((n,b)=>n+b.left,0);return date+' · '+N(amount)+''})(),(c.accountExpiry[id]??c.days)===0?'永久':(c.accountExpiry[id]??c.days)+'天'])}
 const area=host.querySelector('#content');area.innerHTML=(tab==='pool'?'<h3>财务操作记录</h3>':'')+table(heads,rows);if(tab==='balances'){area.querySelector('thead tr').insertAdjacentHTML('beforeend','<th class="sticky-action">操作</th>');area.querySelectorAll('tbody tr').forEach((tr,i)=>{if(!ids[i])return;const td=tr.insertCell();td.className='sticky-action';for(const [label,fn] of [['详情',()=>details(ids[i])],['添加',()=>adjust(ids[i],1)],['扣除',()=>adjust(ids[i],-1)]]){const b=document.createElement('button');b.textContent=label;b.onclick=fn;td.append(b)}})}
 if(tab==='pool'){const ft=area.querySelector('table');ft.querySelector('thead tr').insertAdjacentHTML('beforeend','<th class="sticky-action">操作</th>');ft.querySelectorAll('tbody tr').forEach((tr,i)=>{const r=financeRecords[i];if(!r)return;const cell=tr.insertCell();cell.className='sticky-action';const badge=tr.cells[7];badge.innerHTML='<span style="padding:3px 8px;border-radius:5px;background:'+(r.status==='待审核'?'#fff3d6':r.status==='已通过'?'#e4f4e9':'#fdeaea')+'">'+E(r.status==='已拒绝'?'已退回':r.status)+'</span>';if(r.status==='待审核'){const button=document.createElement('button');button.textContent='审核';button.onclick=()=>dialog('财务审核 · '+r.no,'<p>'+E(r.amount>0?'新增积分':'扣除积分')+'：'+N(Math.abs(r.amount))+'</p><p>申请原因：'+E(r.reason)+'</p><label>审核结果<select name="decision"><option>通过</option><option value="拒绝">退回</option></select></label><label>审核备注 *<textarea name="reviewReason" required></textarea></label>',f=>P.reviewFinance(r.no,f.decision.value,f.reviewReason.value,'演示财务','财务'));cell.append(button)}else cell.textContent='—'})}
 if(tab==='pool'){const labels={'财务新增':'新增积分','财务手动扣除':'扣除积分','收工发放':'收工派发','手动添加':'手动添加','到期退回':'逾期收回'};let balance=0,opening=0,inflow=0,outflow=0;const poolRows=[];s.flows.filter(f=>f.place==='积分池').forEach(f=>{balance+=f.amount;if(start&&P.day(f.time)<start)opening+=f.amount;if(inDate(f.time)){if(f.amount>=0)inflow+=f.amount;else outflow-=f.amount;poolRows.push([f.no,labels[f.type]||f.type,f.account||'—',name(f.account),f.amount,balance,f.reason||'',T(f.time),f.operator])}});poolRows.reverse();poolExport=poolRows;area.insertAdjacentHTML('beforeend',table(['单号','类型','户口号','户口名','金额','公司总积分余额','备注','创建时间','操作人'],poolRows));const poolTable=area.querySelectorAll('table')[1];poolTable.querySelectorAll('tbody tr').forEach(tr=>{if(tr.cells.length>1)tr.cells[1].className='point-type-tag'});}
 if(tab!=='acquire'){const sample=tab==='acquire'?['示例 PB001','DEMO001','演示客户甲','收工存入',1000,'90天',D(Date.now()+89*86400000),'只读示例',T(Date.now()),'—']:tab==='exchange'?['示例 PL001','DEMO001','演示客户甲','酒店',200,'只读示例',T(Date.now()),'示例操作员']:tab==='pool'?['示例 PL001','新增积分',10000,P.day(Date.now()),'只读示例',T(Date.now()),'示例财务',poolTab==='records'?'已通过':'待审核',poolTab==='records'?'示例审核人':'—',poolTab==='records'?T(Date.now()):'—',poolTab==='records'?'示例审核通过':'—','只读示例']:['示例 DEMO001','演示客户甲',800,D(Date.now()+30*86400000),'90天'];if(!rows.length)area.querySelector('tbody').innerHTML='';area.querySelector('tbody').insertAdjacentHTML('beforeend','<tr class="points-example-row">'+sample.map(x=>'<td>'+E(x)+'</td>').join('')+(tab==='balances'?'<td>只读示例</td>':'')+'</tr>');area.insertAdjacentHTML('afterbegin','<p class="muted">浅色行为只读示例，不计入余额、统计或汇出。</p>')}
 if(tab==='acquire'){
 area.insertAdjacentHTML('afterbegin','<p class="muted">演示单 PB-DEMO-EXPIRY-001 可操作并参与本地统计，修改会保存；不会重复生成。</p>');
 const selected=new Set(),toolbar=document.createElement('div');toolbar.className='setting-actions expiry-batch-toolbar';
 const bulk=document.createElement('button');bulk.type='button';bulk.textContent='批量调整有效期（0）';bulk.disabled=true;toolbar.append(bulk);area.querySelector('.table-wrap').before(toolbar);
 const head=area.querySelector('thead tr'),checkHead=document.createElement('th'),all=document.createElement('input');all.type='checkbox';all.setAttribute('aria-label','全选当前筛选结果中的有效积分');checkHead.append(all);head.prepend(checkHead);head.insertAdjacentHTML('beforeend','<th class="sticky-action">操作</th>');
 const boxes=[];const sync=()=>{bulk.disabled=!selected.size;bulk.textContent='批量调整有效期（'+selected.size+'）';all.disabled=!boxes.length;all.checked=!!boxes.length&&selected.size===boxes.length;all.indeterminate=selected.size>0&&selected.size<boxes.length};
 area.querySelectorAll('tbody tr').forEach((tr,i)=>{const cell=tr.insertCell(0),action=tr.insertCell();action.className='sticky-action';
 if(tr.classList.contains('points-example-row')){action.textContent='只读示例';return}
 const batch=s.batches.find(b=>b.no===rows[i]?.[0]);if(!batch)return;
 const valid=true;
 const check=document.createElement('input');check.type='checkbox';check.disabled=!valid;check.setAttribute('aria-label','选择 '+batch.no);cell.append(check);if(valid)boxes.push([check,batch.no]);check.onchange=()=>{check.checked?selected.add(batch.no):selected.delete(batch.no);sync()};
 const edit=document.createElement('button');edit.textContent='调整有效期';edit.disabled=!valid;edit.onclick=()=>editExpiry([batch.no]);const history=document.createElement('button');history.textContent='调整记录';history.onclick=()=>expiryHistory(batch.no);action.append(edit,history);
 });
 all.onchange=()=>{selected.clear();boxes.forEach(([box,id])=>{box.checked=all.checked;if(all.checked)selected.add(id)});sync()};bulk.onclick=()=>editExpiry([...selected]);sync();
 }
 host.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});host.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{range(b.dataset.range);quickRange=b.dataset.range;render()});host.querySelector('#query').onsubmit=e=>{e.preventDefault();const f=e.target;if(f.start.value&&f.end.value&&f.start.value>f.end.value)return;start=f.start.value;end=f.end.value;q=f.q?.value.trim()||'';method=f.method?.value||'';render()};host.querySelector('[name=q]')?.addEventListener('input',e=>{const a=directory().find(a=>a.id.toLowerCase()===e.target.value.trim().toLowerCase());host.querySelector('#query-name').value=a?.name||'';host.querySelector('#query-error').textContent=e.target.value&&!a?'未找到此户口':''});host.querySelector('#export').onclick=()=>csv(heads,rows,tab==='pool'?'财务操作记录':tab==='acquire'?'获取列表':tab==='exchange'?'兑换列表':'户口余额');for(const [id,sign] of [['pool-add',1],['pool-sub',-1]])host.querySelector('#'+id)?.addEventListener('click',()=>poolAdjust(sign));


 if(mode!=='pool'){
 const section=host.querySelector('.points-settings');section.classList.add('points-list-layout');
 const nav=section.querySelector('.settings-nav');
 nav.insertAdjacentHTML('afterend','<div class="ledger-stats">'+[['公司总积分',s.pool],['客户总积分',s.holding],['已使用积分',total]].map(([k,v])=>'<div><span>'+k+'</span><strong>'+N(v)+'</strong></div>').join('')+'</div>');
 const form=host.querySelector('#query'),quick=form.nextElementSibling,exportButton=host.querySelector('#export'),accountInput=form.querySelector('[name=q]'),accountLabel=accountInput.closest('label'),nameLabel=form.querySelector('#query-name').closest('label');
 form.prepend(nameLabel);form.prepend(accountLabel);accountInput.placeholder='输入户口号';form.querySelector('#query-name').placeholder='输入户口号后自动带出';
 form.querySelector('button:not([type])')?.remove();quick.querySelector('[data-range="all"]')?.remove();
 quick.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.range===quickRange));form.insertBefore(quick,exportButton);
 const apply=()=>{if(form.start.value&&form.end.value&&form.start.value>form.end.value){form.end.setCustomValidity('结束日期不能早于开始日期');form.end.reportValidity();return}form.end.setCustomValidity('');start=form.start.value;end=form.end.value;q=accountInput.value.trim();method=form.method?.value||'';render()};
 accountInput.addEventListener('change',apply);form.querySelectorAll('input[type=date],select').forEach(input=>input.addEventListener('change',()=>{quickRange='';apply()}));
 if(tab==='balances'){
 section.classList.add('points-balances-layout');
 form.querySelectorAll('input[type=date]').forEach(input=>input.closest('label').hidden=true);quick.hidden=true;
 area.querySelectorAll('tbody tr').forEach(tr=>{if(tr.cells.length>2)tr.cells[2].classList.add('points-list-amount')});
 }
 const resetButton=document.createElement('button');resetButton.type='button';resetButton.id='points-filter-reset';resetButton.textContent='重置';resetButton.onclick=()=>{q='';method='';range('this');quickRange='this';render()};form.insertBefore(resetButton,exportButton);
 const count=document.createElement('p');count.className='points-list-count';count.textContent='共 '+rows.length+' 笔';area.prepend(count);
 if(tab==='exchange'){section.classList.add('points-exchange-layout');const methodLabel=form.querySelector('[name=method]').closest('label');form.insertBefore(quick,methodLabel);methodLabel.classList.add('exchange-method-filter');}
 if(tab==='acquire'||tab==='exchange')area.querySelectorAll('tbody tr').forEach(tr=>{if(tr.cells.length>4)tr.cells[tab==='acquire'?5:4].classList.add('points-list-amount')});
 }
 if(mode==='pool'){
 host.querySelector('.points-settings').classList.add('pool-layout');
 host.querySelector('.ledger-stats').insertAdjacentHTML('afterend',companyAccountBalances());
 host.querySelectorAll('.ledger-stats>div').forEach((card,i)=>{const note=document.createElement('small');note.textContent=['还款收回现金减池，逾期收回入池','客户目前剩余合计','预定支付 + 垫付还款 + 客户手动扣除 + 公司总积分扣除'][i];card.append(note)});
 const form=host.querySelector('#query'),quick=form.nextElementSibling,exportButton=host.querySelector('#export');
 form.querySelector('button:not([type])')?.remove();quick.querySelector('[data-range="all"]')?.remove();
 quick.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.range===quickRange));
 form.insertBefore(quick,exportButton);exportButton.textContent='汇出';
 form.querySelectorAll('input[type=date]').forEach(input=>input.onchange=()=>{if(form.start.value&&form.end.value&&form.start.value>form.end.value){input.setCustomValidity('开始日期不能晚于结束日期');input.reportValidity();return}input.setCustomValidity('');start=form.start.value;end=form.end.value;quickRange='';render()});
 const actions=host.querySelector('#pool-add').parentElement,bar=document.createElement('div');bar.className='pool-list-toolbar';bar.innerHTML='<nav class="pool-subtabs"><button type="button" data-pool="pending">待审核</button><button type="button" data-pool="records">操作记录</button><button type="button" data-pool="flows">公司积分总流水</button></nav>';bar.append(actions);area.before(bar);bar.querySelectorAll('[data-pool]').forEach(b=>{b.classList.toggle('active',b.dataset.pool===poolTab);b.onclick=()=>{poolTab=b.dataset.pool;render()}});
 const tables=area.querySelectorAll('.table-wrap'),equation=area.querySelector('.pool-equation');area.querySelector('h3')?.remove();
 tables[0].hidden=poolTab==='flows';tables[1].hidden=poolTab!=='flows';if(equation)equation.hidden=poolTab!=='flows';
 const note=area.querySelector(':scope > p.muted');if(note)note.hidden=poolTab==='flows';
 const description=document.createElement('p');description.className='muted pool-record-count';description.textContent=(poolTab==='pending'?'待财务审核，通过后才发生积分变动':'审核通过或退回的操作记录')+' · 共 '+rows.length+' 笔';description.hidden=poolTab==='flows';tables[0].before(description);
 const colorAmounts=(table,data,col)=>table.querySelectorAll('tbody tr:not(.points-example-row)').forEach((tr,i)=>{if(!data[i])return;const value=Number(data[i][col]);tr.cells[col].textContent=(value>0?'+':'')+N(value);tr.cells[col].classList.add(value<0?'negative':'positive','pool-amount')});colorAmounts(tables[0],rows,2);colorAmounts(tables[1],poolExport,4);
 tables[1].querySelectorAll('tbody tr').forEach((tr,i)=>{if(!poolExport[i])return;tr.cells[1].innerHTML='<span class="pool-type '+(poolExport[i][4]<0?'out':'in')+'">'+E(poolExport[i][1])+'</span>';tr.cells[5].classList.add('pool-balance')});
 exportButton.onclick=()=>poolTab!=='flows'?csv(heads,rows,poolTab==='pending'?'待审核':'操作记录'):csv(['单号','类型','户口号','户口名','金额','公司总积分余额','备注','创建时间','操作人'],poolExport,'公司总积分流水');
 }
 }render();
}
