'use strict';
const $ = id => document.getElementById(id);
const cfg = window.SANCTUARY_CONFIG || {};
const safeUrl = value => { try { const u = new URL(String(value)); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; } };
const base = safeUrl(cfg.supabaseUrl).replace(/\/$/, '');
const key = String(cfg.supabaseAnonKey || '');
const online = Boolean(base && key);
const defaultSettings = {title:'Thánh Vực Tử Nguyệt',subtitle:'Nơi những câu chuyện thức giấc dưới ánh trăng tím.',background_url:'',logo_url:'',accent:'#aa8aff'};
const storageKey = 'tu-nguyet-demo-v1';
let chars = [], reviews = [], settings = {...defaultSettings}, session = null, isAdmin = false, loadError = '';
const make = (tag, text, cls) => { const n = document.createElement(tag); if(text != null) n.textContent = String(text); if(cls) n.className = cls; return n; };
function button(text, action, cls='ghost'){const b=make('button',text,'btn '+cls);b.type='button';b.addEventListener('click',action);return b;}
function link(text,url){const a=make('a',text,'btn primary');const safe=safeUrl(url);if(safe){a.href=safe;a.target='_blank';a.rel='noopener noreferrer';}else{a.removeAttribute('href');a.setAttribute('aria-disabled','true');a.textContent='Chưa có link hợp lệ';}return a;}
function image(url, alt, cls){const u=safeUrl(url);if(!u)return null;const i=make('img',null,cls);i.src=u;i.alt=alt;i.loading='lazy';i.referrerPolicy='no-referrer';i.addEventListener('error',()=>i.remove());return i;}
function empty(parent,title,detail){const e=make('div',null,'empty');e.append(make('strong',title),make('span',detail));parent.append(e);}
function status(id,msg,type=''){const n=$(id);n.textContent=msg;n.className='form-status '+type;}
function formData(form){return Object.fromEntries(new FormData(form));}
function setForm(form,data){for(const [k,v] of Object.entries(data)){const field=form.elements.namedItem(k);if(field&&typeof v!=='object')field.value=v==null?'':v;}}
function tagsOf(c){return String(c.tags||'').split(',').map(t=>t.trim()).filter(Boolean);}
function tagRow(c){const d=make('div',null,'tags');for(const t of tagsOf(c))d.append(make('span',t,'tag'));return d;}
function normalized(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();}
function validateLinks(data,...keys){for(const k of keys){data[k]=String(data[k]||'').trim();if(data[k]&&!safeUrl(data[k]))throw new Error('Link phải là địa chỉ HTTPS hợp lệ.');}return data;}
function errorText(e){return e instanceof Error?e.message:'Đã xảy ra lỗi.';}
function saveDemo(){localStorage.setItem(storageKey,JSON.stringify({characters:chars,settings}));}
async function api(path,opts={}){
 const {method='GET',body,admin=false,prefer}=opts;
 if(!online)throw new Error('Chưa kết nối cơ sở dữ liệu.');
 if(admin&&(!session||!isAdmin))throw new Error('Bạn cần đăng nhập quản trị.');
 const headers={apikey:key,'Content-Type':'application/json'};
 const token=admin?session.access_token:(key.split('.').length===3?key:null);
 if(token)headers.Authorization='Bearer '+token;
 if(prefer)headers.Prefer=prefer;
 const response=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 if(!response.ok){if(response.status===401&&admin){session=null;isAdmin=false;showAdmin();}throw new Error('Máy chủ từ chối yêu cầu ('+response.status+'). Kiểm tra kết nối hoặc quyền truy cập.');}
 if(response.status===204)return null;
 const t=await response.text();return t?JSON.parse(t):null;
}
const rest=(path,opts)=>api('/rest/v1/'+path,opts);
async function loadPublic(){
 loadError='';
 try{
 if(online){
 const [c,r,s]=await Promise.all([rest('characters?select=*&order=created_at.desc'),rest('feedback?select=id,nickname,rating,body,image_url,reply,created_at&approved=eq.true&order=created_at.desc'),rest('site_settings?id=eq.1&select=*')]);
 chars=c||[];reviews=r||[];settings={...defaultSettings,...(s?.[0]||{})};
 }else{
 let bundled={};try{const r=await fetch('content.json',{cache:'no-store'});if(r.ok)bundled=await r.json();}catch{}
 let local={};try{local=JSON.parse(localStorage.getItem(storageKey)||'{}');}catch{}
 chars=Array.isArray(local.characters)?local.characters:Array.isArray(bundled.characters)?bundled.characters:[];
 settings={...defaultSettings,...(bundled.settings||{}),...(local.settings||{})};reviews=[];
 }
 }catch(e){loadError=errorText(e);}
 renderAll();
}
function applySettings(){
 $('brand-name').textContent=settings.title||defaultSettings.title;
 document.title=(settings.title||defaultSettings.title)+' • Kinz';
 $('hero-subtitle').textContent=settings.subtitle||defaultSettings.subtitle;
 const accent=/^#[0-9a-f]{6}$/i.test(settings.accent)?settings.accent:defaultSettings.accent;
 document.documentElement.style.setProperty('--accent',accent);
 const bg=safeUrl(settings.background_url);
 if(bg)document.documentElement.style.setProperty('--custom-bg','url('+JSON.stringify(bg)+')');else document.documentElement.style.removeProperty('--custom-bg');
 const mark=document.querySelector('.brand-mark');mark.replaceChildren();const logo=image(settings.logo_url,'Logo');mark.append(logo||document.createTextNode('☾'));if(logo)logo.addEventListener('error',()=>mark.replaceChildren(document.createTextNode('☾')));
}
function renderChars(){
 const old=$('genre').value,genres=[...new Set(chars.flatMap(tagsOf))].sort((a,b)=>a.localeCompare(b,'vi'));
 $('genre').replaceChildren(make('option','Tất cả thể loại'));$('genre').firstChild.value='';
 for(const g of genres){const o=make('option',g);o.value=g;$('genre').append(o);}if(genres.includes(old))$('genre').value=old;
 const q=normalized($('search').value),genre=$('genre').value;
 const filtered=chars.filter(c=>(!genre||tagsOf(c).includes(genre))&&normalized([c.name,c.tags,c.story].join(' ')).includes(q));
 const grid=$('char-grid');grid.replaceChildren();$('char-count').textContent=filtered.length+' nhân vật';
 if(loadError){empty(grid,'Không tải được dữ liệu',loadError);return;}
 if(!filtered.length){empty(grid,chars.length?'Không tìm thấy nhân vật':'Kho Char đang chờ mở cửa',chars.length?'Thử từ khóa hoặc thể loại khác.':'Những câu chuyện đầu tiên sẽ xuất hiện khi Kinz đăng nhân vật.');return;}
 for(const c of filtered){const card=make('article',null,'char-card'),art=make('div','☾','char-art'),img=image(c.image_url,c.name);if(img){art.replaceChildren(img);img.addEventListener('error',()=>art.textContent='☾');}const info=make('div',null,'char-info');info.append(make('h3',c.name),tagRow(c),make('p',c.story),button('Xem cốt truyện →',()=>openChar(c),'ghost'));card.append(art,info);grid.append(card);}
}
function openChar(c){const d=$('char-detail');d.replaceChildren();const img=image(c.image_url,c.name,'detail-art');if(img)d.append(img);d.append(make('h3',c.name),tagRow(c),make('div',c.story,'story'),link('Bắt đầu role ↗',c.role_url));$('char-dialog').showModal();}
function renderPrices(){
 const packages=[
 ['Basic','10.000đ','Nhẹ nhàng, đầy đủ thiết yếu.',['Màu sắc và nền chat','Avatar, tên User & Char','Font rõ, icon cơ bản','Tối ưu Android/iOS']],
 ['Advanced','30.000đ','Cá tính hơn với giao diện đồng bộ.',['Toàn bộ Basic','Hiệu ứng và chuyển động nhẹ','Icon, nút, thanh trạng thái','Dark/Light, nhạc nền theo yêu cầu']],
 ['Premium','50.000đ','Thế giới nhập vai của riêng bạn.',['Toàn bộ Advanced','Menu mở rộng, hiệu ứng đặc biệt','Hệ thống RP: túi đồ, kỹ năng, trạng thái','Hỗ trợ điều chỉnh thiết kế 2–3 lần']]
 ];
 $('prices').replaceChildren();for(const [name,price,desc,features] of packages){const card=make('article',null,'price-card'+(name==='Advanced'?' featured':''));const ul=make('ul',null,'feature-list');features.forEach(f=>ul.append(make('li',f)));card.append(make('div','CUSTOM / '+name.toUpperCase(),'eyebrow'),make('h3',name),make('div',price,'price'),make('p',desc),ul,button('Chọn '+name,()=>{$('order-form').elements.package.value=name;$('order-panel').scrollIntoView({behavior:'smooth'});},'primary'));$('prices').append(card);}
}
function renderReviews(){
 const summary=$('feedback-summary'),list=$('reviews');summary.replaceChildren();list.replaceChildren();
 const avg=reviews.length?reviews.reduce((n,r)=>n+Number(r.rating),0)/reviews.length:0;
 summary.append(make('div','ĐÁNH GIÁ CỘNG ĐỒNG','eyebrow'),make('div',reviews.length?avg.toFixed(1)+'/5':'—','rating-big'),make('div',reviews.length?'★'.repeat(Math.round(avg))+'☆'.repeat(5-Math.round(avg)):'☆☆☆☆☆','stars-text'),make('div',reviews.length+' feedback đã duyệt','muted small'));
 if(loadError){empty(list,'Không tải được feedback',loadError);return;}
 if(!reviews.length){empty(list,'Chưa có feedback công khai','Hãy gửi lời nhắn đầu tiên cho thánh vực.');return;}
 for(const r of reviews){const el=make('article',null,'review'),head=make('header');head.append(make('strong',r.nickname),make('span','★'.repeat(Math.max(0,Math.min(5,Number(r.rating)||0))),'stars-text'));el.append(head,make('p',r.body));const img=image(r.image_url,'Ảnh feedback');if(img)el.append(img);if(r.reply)el.append(make('div','Kinz: '+r.reply,'reply'));list.append(el);}
}
function renderAll(){applySettings();renderChars();renderReviews();showAdmin();}
function openDraft(text){$('draft-text').value=text;status('copy-status','');$('draft-dialog').showModal();}
async function submitOrder(e){e.preventDefault();const b=$('order-submit');b.disabled=true;status('order-status','');try{const d=validateLinks(formData(e.target),'reference_url');if(!online){openDraft('ĐẶT THEME — THÁNH VỰC TỬ NGUYỆT\nTên: '+d.nickname+'\nLiên hệ: '+d.contact+'\nGói: '+d.package+'\nThiết bị: '+d.device+'\nChủ đề: '+d.concept+'\nYêu cầu: '+d.details+'\nTham khảo: '+(d.reference_url||'Không có'));return;}await rest('theme_orders',{method:'POST',body:d,prefer:'return=minimal'});e.target.reset();status('order-status','Đã gửi đơn cho quản trị viên.','ok');}catch(e){status('order-status',errorText(e),'error');}finally{b.disabled=false;}}
async function submitFeedback(e){e.preventDefault();const b=$('feedback-submit');b.disabled=true;status('feedback-status','');try{const d=validateLinks(formData(e.target),'image_url');d.rating=Number(d.rating);if(!online){openDraft('FEEDBACK — THÁNH VỰC TỬ NGUYỆT\nTên: '+d.nickname+'\nĐánh giá: '+d.rating+'/5\nNhận xét: '+d.body+'\nẢnh: '+(d.image_url||'Không có'));return;}await rest('feedback',{method:'POST',body:d,prefer:'return=minimal'});e.target.reset();status('feedback-status','Đã gửi feedback. Nội dung sẽ hiện khi được duyệt.','ok');}catch(e){status('feedback-status',errorText(e),'error');}finally{b.disabled=false;}}
function showAdmin(){
 const accessible=!online||isAdmin;
 $('admin-notice').textContent=online?(isAdmin?'Bạn đang quản trị dữ liệu trực tuyến. Không chia sẻ mật khẩu.':'Đăng nhập bằng tài khoản quản trị đã được cấp quyền.'): 'Chế độ dùng thử: thay đổi Char và giao diện chỉ lưu trong trình duyệt này, không công khai cho người khác. Không có đăng nhập thật; đơn và feedback chỉ tạo phiếu sao chép. Cần kết nối Supabase để bật quản trị bảo mật.';
 $('login-panel').hidden=!online||isAdmin;$('admin-tools').hidden=!accessible;$('online-admin').hidden=!online||!isAdmin;$('logout').hidden=!online||!isAdmin;
 if(!accessible)return;
 $('admin-mode').textContent=online?'Quản trị trực tuyến':'Dùng thử trên thiết bị';
 setForm($('settings-form'),settings);renderAdminChars();
}
function resetChar(){ $('char-form').reset();$('char-form').elements.id.value='';$('char-form-title').textContent='Đăng nhân vật mới'; }
function renderAdminChars(){
 const list=$('admin-chars');list.replaceChildren();if(!chars.length){empty(list,'Chưa có nhân vật','Điền biểu mẫu để thêm Char.');return;}
 for(const c of chars){const el=make('div',null,'admin-item');el.append(make('strong',c.name),make('p',c.tags));const row=make('div',null,'button-row');row.append(button('Sửa',()=>{setForm($('char-form'),c);$('char-form-title').textContent='Chỉnh sửa '+c.name;$('char-form').scrollIntoView({behavior:'smooth'});}),button('Xóa',async()=>{if(!confirm('Xóa nhân vật '+c.name+'?'))return;try{if(online)await rest('characters?id=eq.'+encodeURIComponent(c.id),{method:'DELETE',admin:true});else{chars=chars.filter(x=>x.id!==c.id);saveDemo();}await loadPublic();resetChar();status('char-status','Đã xóa nhân vật.','ok');}catch(e){status('char-status',errorText(e),'error');}},'danger'));el.append(row);list.append(el);}
}
async function saveChar(e){e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{const d=validateLinks(formData(e.target),'image_url','role_url');const id=d.id;delete d.id;if(!safeUrl(d.role_url))throw new Error('Cần link role HTTPS.');if(online){if(id)await rest('characters?id=eq.'+encodeURIComponent(id),{method:'PATCH',admin:true,body:d,prefer:'return=minimal'});else await rest('characters',{method:'POST',admin:true,body:d,prefer:'return=minimal'});}else{const item={...d,id:id||(crypto.randomUUID?crypto.randomUUID():String(Date.now()))};chars=id?chars.map(x=>x.id===id?item:x):[item,...chars];saveDemo();}resetChar();await loadPublic();status('char-status',online?'Đã lưu nhân vật trực tuyến.':'Đã lưu bản dùng thử trên trình duyệt.','ok');}catch(e){status('char-status',errorText(e),'error');}finally{if(b)b.disabled=false;}}
async function saveSettings(e){e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{const d=validateLinks(formData(e.target),'background_url','logo_url');if(online)await rest('site_settings?id=eq.1',{method:'PATCH',admin:true,body:d,prefer:'return=minimal'});else{settings={...settings,...d};saveDemo();}await loadPublic();status('settings-status','Đã lưu giao diện'+(online?' trực tuyến.':' trên thiết bị này.'),'ok');}catch(e){status('settings-status',errorText(e),'error');}finally{if(b)b.disabled=false;}}
async function login(e){e.preventDefault();const b=e.submitter;if(b)b.disabled=true;status('login-status','Đang đăng nhập…');try{const d=formData(e.target);session=await api('/auth/v1/token?grant_type=password',{method:'POST',body:d});const response=await fetch(base+'/rest/v1/admin_users?select=user_id&user_id=eq.'+encodeURIComponent(session.user.id),{headers:{apikey:key,Authorization:'Bearer '+session.access_token}});if(!response.ok||!(await response.json()).length){session=null;throw new Error('Tài khoản chưa được cấp quyền quản trị.');}isAdmin=true;e.target.reset();showAdmin();await loadAdmin();}catch(e){session=null;isAdmin=false;status('login-status',errorText(e),'error');}finally{if(b)b.disabled=false;}}
async function loadAdmin(){if(!online||!isAdmin)return;const orders=$('admin-orders'),feed=$('admin-reviews');orders.replaceChildren(make('p','Đang tải…'));feed.replaceChildren(make('p','Đang tải…'));try{const [os,rs]=await Promise.all([rest('theme_orders?select=*&order=created_at.desc',{admin:true}),rest('feedback?select=*&order=created_at.desc',{admin:true})]);orders.replaceChildren();feed.replaceChildren();if(!os.length)empty(orders,'Chưa có đơn theme','Đơn gửi từ website sẽ xuất hiện ở đây.');if(!rs.length)empty(feed,'Chưa có feedback','Feedback mới sẽ chờ duyệt.');
 for(const o of os){const el=make('div',null,'admin-item');el.append(make('strong',o.nickname+' · '+o.package),make('p','Liên hệ: '+o.contact+'\nThiết bị: '+o.device+'\nChủ đề: '+o.concept+'\n'+o.details));if(o.reference_url)el.append(link('Ảnh tham khảo ↗',o.reference_url));const select=make('select');for(const v of ['Mới','Đang làm','Hoàn tất','Đã hủy']){const op=make('option',v);op.value=v;select.append(op);}select.value=o.status;select.setAttribute('aria-label','Trạng thái đơn của '+o.nickname);const st=make('p','');el.append(select,button('Lưu trạng thái',async()=>{try{await rest('theme_orders?id=eq.'+encodeURIComponent(o.id),{method:'PATCH',admin:true,body:{status:select.value},prefer:'return=minimal'});st.textContent='Đã cập nhật.';}catch(e){st.textContent=errorText(e);}}),st);orders.append(el);}
 for(const r of rs){const el=make('div',null,'admin-item');el.append(make('strong',r.nickname+' · '+r.rating+'/5'),make('p',r.body),make('p',r.approved?'Đã duyệt':'Chờ duyệt'));if(r.image_url)el.append(link('Ảnh feedback ↗',r.image_url));const reply=make('textarea');reply.value=r.reply||'';reply.maxLength=1500;reply.placeholder='Phản hồi của Kinz';reply.setAttribute('aria-label','Phản hồi');const row=make('div',null,'button-row');const msg=make('p','');const update=async approved=>{try{await rest('feedback?id=eq.'+encodeURIComponent(r.id),{method:'PATCH',admin:true,body:{approved,reply:reply.value},prefer:'return=minimal'});await loadPublic();await loadAdmin();}catch(e){msg.textContent=errorText(e);}};row.append(button(r.approved?'Lưu phản hồi':'Duyệt và lưu',()=>update(true),'primary'),button('Ẩn / lưu chưa duyệt',()=>update(false)),button('Xóa',async()=>{if(!confirm('Xóa feedback này?'))return;try{await rest('feedback?id=eq.'+encodeURIComponent(r.id),{method:'DELETE',admin:true});await loadPublic();await loadAdmin();}catch(e){msg.textContent=errorText(e);}},'danger'));el.append(reply,row,msg);feed.append(el);}
 }catch(e){orders.replaceChildren(make('p',errorText(e)));feed.replaceChildren(make('p',errorText(e)));}}
function route(){const id=location.hash.slice(1);const active=['home','chars','themes','feedback','admin'].includes(id)?id:'home';document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==active);document.querySelectorAll('[data-nav]').forEach(a=>{const on=a.dataset.nav===active;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});$('nav').classList.remove('open');$('nav-toggle').setAttribute('aria-expanded','false');window.scrollTo(0,0);if(active==='admin'&&isAdmin)loadAdmin();}
function exportData(){const blob=new Blob([JSON.stringify({characters:chars,settings},null,2)],{type:'application/json'});const u=URL.createObjectURL(blob),a=make('a');a.href=u;a.download='content.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('nav-toggle').addEventListener('click',()=>{const open=$('nav').classList.toggle('open');$('nav-toggle').setAttribute('aria-expanded',String(open));});
window.addEventListener('hashchange',route);
$('search').addEventListener('input',renderChars);$('genre').addEventListener('change',renderChars);
$('close-char').addEventListener('click',()=>$('char-dialog').close());$('close-draft').addEventListener('click',()=>$('draft-dialog').close());
$('copy-draft').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('draft-text').value);status('copy-status','Đã sao chép.','ok');}catch{$('draft-text').select();status('copy-status','Hãy chọn và sao chép thủ công.');}});
$('order-form').addEventListener('submit',submitOrder);$('feedback-form').addEventListener('submit',submitFeedback);$('char-form').addEventListener('submit',saveChar);$('settings-form').addEventListener('submit',saveSettings);$('login-form').addEventListener('submit',login);
$('cancel-edit').addEventListener('click',()=>{resetChar();status('char-status','');});$('export-data').addEventListener('click',exportData);$('reload-admin').addEventListener('click',loadAdmin);
$('logout').addEventListener('click',async()=>{try{if(session)await fetch(base+'/auth/v1/logout',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.access_token}});}catch{}session=null;isAdmin=false;$('admin-orders').replaceChildren();$('admin-reviews').replaceChildren();resetChar();showAdmin();});
$('connection-state').textContent=online?'Chế độ dữ liệu trực tuyến':'Chế độ thử nghiệm · chưa kết nối dữ liệu';
$('order-mode').textContent=online?'Gửi yêu cầu trực tiếp đến quản trị viên.':'Chưa có kết nối gửi đơn. Bạn có thể tạo phiếu và sao chép để gửi riêng.';
$('feedback-mode').textContent=online?'Nội dung sẽ được duyệt trước khi xuất hiện công khai.':'Chưa có kết nối gửi feedback. Bạn có thể tạo nội dung để sao chép và gửi riêng.';
$('order-submit').textContent=online?'Gửi đơn đặt theme':'Tạo phiếu đặt theme';$('feedback-submit').textContent=online?'Gửi feedback':'Tạo nội dung feedback';
renderPrices();route();loadPublic();