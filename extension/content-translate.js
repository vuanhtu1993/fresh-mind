(()=>{var v,we,Xe,U,ie,Y,ke,X,Ce,_e,ce,Ge,W=Symbol.for("pv"),Z={},ee=[],Qe=/^m(i|n|o|s|text|space)$/,Te=Array.isArray,Se=ee.slice,B=Object.assign;function I(t){t&&t.parentNode&&t.remove()}function G(t,e,n,o,r){var a={type:t,props:e,key:n,ref:o,__k:null,__:null,__b:0,__e:null,__c:null,constructor:W,__v:r||++we,__i:-1,__u:0};return!r&&v.vnode&&v.vnode(a),a}function D(t){return t.children}function Q(t,e){this.props=t,this.context=e,this.__g=0}function O(t,e){if(e!=null){for(var n;e<t.__k.length;e++)if((n=t.__k[e])&&n.__e)return n.__e;if(typeof t.type!="function"||t.props.__P)return null}return t.__&&O(t.__,t.__i+1)}function ve(t){(8&t.__g||(t.__g|=8,U.push(t),Y++))&&ie==v.debounceRendering||((ie=v.debounceRendering)||queueMicrotask)(Ee)}function Ee(){try{for(var t,e,n,o,r,a,_,c=1;U.length;)if(v.__k&&v.__k(),U.length>c&&U.sort(ke),t=U.shift(),c=U.length,t&&8&t.__g&&(r=t.__P)&&(o=(e=t.__v).__e,a=[],_=[],(n=B({constructor:W},e)).__v=e.__v+1,v.vnode&&v.vnode(n),le(r,n,e,t.__n,r.namespaceURI,32&e.__u?[o]:null,a,o||O(e),32&e.__u,_),n.__v=e.__v,n.__.__k[n.__i]=n,Le(a,n,_),e.__=e.__e=null,n.__e!=o))for(;(n=n.__)&&n.__c&&!n.props.__P;)n.__e=null,n.__k.some(function(l){return l&&(n.__e=l.__e)})}finally{(Y=U.length)&&(ie||queueMicrotask)(Ee)}}function Me(t,e,n,o,r,a,_,c,l,b,i){var y,m,s,g,k,f,d,u=o.__k||ee;for(Te(e)||(e=[e]),l=Je(n,e,u,l,f=e.length),y=0;y<f;y++)(s=n.__k[y])!=null&&(m=~s.__i&&u[s.__i]||Z,s.__i=y,d=le(t,s,m,r,a,_,c,l,b,i),g=s.__e,(m.ref!=s.ref||8&m.__u)&&(m.ref&&ue(m.ref,null,s,m),s.ref&&i.push(s.ref,s.__c||g,s)),k=k||g,!(4&s.__u)||s.__v&&l&&l==m.__e&&typeof s.type=="function"?typeof s.type=="function"&&d!==void 0?l=d:g&&(l=g.nextSibling):l=Pe(s,l,t,!m.__v),m.__&&(m.__=m.__e=null),s.__u&=-21);return n.__e=k,l}function Je(t,e,n,o,r){var a,_,c,l,b,i,y,m,s,g=n.length,k=g,f=0,d=0,u=t.__k=Array(r);for(a=0;a<r;a++)(_=e[a])!=null&&typeof _!="boolean"&&typeof _!="function"?(typeof _!="object"||_.constructor===String?_=u[a]=G(null,_):Te(_)?_=u[a]=G(D,{children:_}):_.constructor===W&&_.__b?_=u[a]=G(_.type,_.props,_.key,_.ref,_.__v):u[a]=_,l=a+f,_.__=t,_.__b=t.__b+1,c=null,~(b=_.__i=Ye(_,n,l,k))&&(k--,(c=n[b])&&(c.__u|=2)),c&&c.__v?(_.__u|=16,b==l-1?f--:b==l+1?f++:b!=l&&(b>l?f--:f++,d=1)):(~b||(r>g?f--:r<g&&f++),typeof _.type!="function"&&(_.__u|=4))):u[a]=null;if(d){for(i=[],y=[],a=0;a<r;a++)if((_=u[a])&&16&_.__u){for(f=0,m=i.length;f<m;)i[s=f+m>>1]<_.__i?f=s+1:m=s;i[f]=_.__i,y[a]=f+1}for(f=i.length;a--;)y[a]&&(y[a]==f?f--:u[a].__u|=4)}if(k)for(a=0;a<g;a++)!(c=n[a])||2&c.__u||(c.__e==o&&(o=O(c)),fe(c,c));return o}function Pe(t,e,n,o){var r,a,_,c,l;if(typeof t.type=="function"){if(t.props.__P)return e;if(r=t.__k)for(a=0;a<r.length;a++)(_=r[a])&&(_.__=t,e=Pe(_,e,n,!1));return e}for(e&&!e.parentNode&&(e=O(t))&&!e.parentNode&&(e=null),c=t.__e,l=e;l&&l.nodeType==8;)l=l.nextSibling;for(c!=l&&(!o&&n.moveBefore&&c.parentNode?n.moveBefore(c,e):n.insertBefore(c,e||null)),e=c;(e=e&&e.nextSibling)&&e.nodeType==8&&!e.data.startsWith("$s"););return e}function Ye(t,e,n,o){var r,a=t.key,_=t.type,c=e[n],l=c&&!(2&c.__u);if(c===null&&a==null||l&&a==c.key&&_==c.type)return n;if(o>(l?1:0)){for(r=n-1;r>=0;r--)if((c=e[r])&&!(2&c.__u)&&a==c.key&&_==c.type)return r;for(r=n+1;r<e.length;r++)if((c=e[r])&&!(2&c.__u)&&a==c.key&&_==c.type)return r}return-1}function xe(t,e,n){n==null&&(n=""),e[0]=="-"?t.setProperty(e,n):t[e]=n}function K(t,e,n,o,r){var a,_;if(e=="style")if(typeof n=="string")t.style.cssText=n;else{if(typeof o=="string"&&(t.style.cssText=o=""),o)for(e in o)n&&e in n||xe(t.style,e);if(n)for(e in n)o&&n[e]===o[e]||xe(t.style,e,n[e])}else if(e[0]=="o"&&e[1]=="n")typeof n!="function"&&(n=null),(t.__e||(t.__e={}))[e]=n,n&&typeof o=="function"||(_=ce[e]||(ce[e]=Ze(e)),(t.__a||(t.__a={}))[e]=_e,a=e!=(e=e.replace(Ce,"$1")),(e=e.slice(2))[0]<"a"&&(e=e.toLowerCase()),n?t.addEventListener(e,_,a):t.removeEventListener(e,_,a));else{if(r=="http://www.w3.org/2000/svg")e=e.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(e!="width"&&e!="height"&&e!="href"&&e!="list"&&e!="form"&&e!="tabIndex"&&e!="download"&&e!="rowSpan"&&e!="colSpan"&&e!="role"&&e!="popover"&&e in t)try{return void(t[e]=n??"")}catch{}if(typeof n=="function")return;n==null||n===!1&&e[4]!="-"?t.removeAttribute(e):t.setAttribute(e,e=="popover"&&n==1?"":n)}}function Ze(t){return function(e){var n=this.__e;if(n){if(n=n[t],e[X]==null)e[X]=_e++;else if(e[X]<this.__a[t])return;return n(v.event?v.event(e):e)}}}function le(t,e,n,o,r,a,_,c,l,b){var i,y,m,s,g,k,f,d,u,p,h,w,N,R,L,S,E,P,H=e.type;if(e.constructor!==W)return null;128&n.__u&&(l=32&n.__u,i=n.__c.__z)&&(e.__u|=l,y=a=[],i.nodeType==8?c=J(i,a):a.push(i),c=a[0]||c),(i=v.__b)&&i(e);e:if(typeof H=="function"){m=_.length;try{if(d=e.props,u=(i=H.prototype)&&i.render,p=(i=H.contextType)&&o[i.__c],h=i?p?p.props.value:i.__:o,(s=n.__c)?(e.__c=s,2&s.__g&&(s.__g|=1)):(u?e.__c=s=new H(d,h):(e.__c=s=new Q(d,h),s.constructor=H,s.render=tt),p&&p.sub(s),s.state||(s.state={}),s.__n=o,s.__g|=8,s.__h=[],s.__k=[]),u&&(s.__s||(s.__s=s.state),H.getDerivedStateFromProps&&(s.__s==s.state&&(s.__s=B({},s.__s)),B(s.__s,H.getDerivedStateFromProps(d,s.__s)))),g=s.props,k=s.state,s.__v=e,n.__c){if(d!==g&&u&&!H.getDerivedStateFromProps&&s.componentWillReceiveProps&&s.componentWillReceiveProps(d,h),e.__v==n.__v&&!(8&s.__g)||!(4&s.__g)&&s.shouldComponentUpdate&&s.shouldComponentUpdate(d,s.__s,h)===!1){e.__v!=n.__v&&(s.props=d,s.state=s.__s,s.__g&=-9),e.__e=n.__e,e.__k=n.__k,e.__k.some(function(A){A&&(A.__=e)}),ee.push.apply(s.__h,s.__k),s.__k=[],s.__h.length&&_.push(s),c=O(n);break e}s.componentWillUpdate&&s.componentWillUpdate(d,s.__s,h),u&&s.componentDidUpdate&&s.__h.push(function(){s.componentDidUpdate(g,k,f)})}else u&&!H.getDerivedStateFromProps&&s.componentWillMount&&s.componentWillMount(),u&&s.componentDidMount&&s.__h.push(s.componentDidMount);s.context=h,s.props=d,s.__P=t,s.__g&=-5,w=v.__r,N=u?1:25;do s.__g&=-9,w&&w(e),i=s.render(s.props,s.state=s.__s,s.context);while(8&s.__g&&--N);u&&(ee.push.apply(s.__h,s.__k),s.__k=[]),s.state=s.__s,s.getChildContext&&(o=B({},o,s.getChildContext())),u&&n.__c&&s.getSnapshotBeforeUpdate&&(f=s.getSnapshotBeforeUpdate(g,k)),R=i&&i.type===D&&i.key==null?i.props.children:i,d.__P&&(i=c,r=(t=d.__P).namespaceURI,l=a=null,n.props&&n.props.__P!=t&&(n.__k.some(function(A){A&&fe(A,A)}),n.__k=null),c=n.__k&&O(n,0)),c=Me(t,R,e,n,o,r,a,_,c,l,b),d.__P&&(e.__e=null,c=i),e.__u&=-161,y&&y.some(I),s.__h.length&&_.push(s),1&s.__g&&(s.__g&=-4)}catch(A){if(_.length=m,e.__v=null,l||a)if(A&&A.then){if(e.__u|=128|l,a){for(~(E=a.indexOf(c||void 0))||(E=a.length);(P=a[E-1])&&P.nodeType==8;)E--;for(;E<a.length;E++)if(P=a[E])if(a[E]=null,L){if(P==S)break}else{if(P.nodeType!=8)break;P.data.startsWith("$s")&&(S=J(L=P))}}if(!L){for(;c&&c.nodeType==8&&c.nextSibling;)c=c.nextSibling;L=c}(i=J(L=e.__c.__z||(e.__c.__z=L)))?(e.__e=L,c=i):e.__e=c,c=c&&c.nextSibling}else a&&a.some(I);else e.__e=n.__e;e.__k||(e.__k=n.__k||[]),e.__k.some(function(ye){ye&&(ye.__=e)}),A&&A.then||Ae(e),(i=n.__c)&&i.__v!=e&&((e.__c=i).__v=e),v.__e(A,e,n)}}else c=e.__e=et(n.__e,e,n,o,r,a,_,l,b,t);return(i=v.diffed)&&i(e),c}function J(t,e){if(t&&t.nodeType==8&&t.data.startsWith("$s"))for(var n=1;t=t.nextSibling;){if(t.nodeType==8){if(t.data.startsWith("$s"))n++;else if(t.data.startsWith("/$s")&&!--n)return t}e&&e.push(t)}}function Ae(t){t&&(t.__c&&(t.__c.__g|=4),t.__k&&t.__k.some(Ae))}function Le(t,e,n){for(var o=0;o<n.length;)ue(n[o++],n[o++],n[o++]);v.__c&&v.__c(e,t),t.some(function(r){try{t=r.__h,r.__h=[],t.some(function(a){a.call(r)})}catch(a){v.__e(a,r.__v)}})}function et(t,e,n,o,r,a,_,c,l,b){var i,y,m,s,g,k,f,d,u=n.props||Z,p=e.props,h=e.type;if(h=="svg"?r="http://www.w3.org/2000/svg":h=="math"?r="http://www.w3.org/1998/Math/MathML":r||(r="http://www.w3.org/1999/xhtml"),a){for(i=0;i<a.length;i++)if((g=a[i])&&(h?g.localName==h:g.nodeType==3)){t=g,a[i]=null;break}}if(!t){if(d=b.ownerDocument||document,!h)return d.createTextNode(p);t=d.createElementNS(r,h,p.is?p:b),c&&(v.__m&&v.__m(e,a),c=!1),a=null}if(h){if(b=h=="template"&&t.content||t,a=h=="textarea"&&p.defaultValue!=null?null:a&&Se.call(b.childNodes),!c&&a)for(u={},i=0;i<t.attributes.length;i++)u[(g=t.attributes[i]).name]=g.value;for(i in u)g=u[i],i=="dangerouslySetInnerHTML"?m=g:i=="children"||i in p||i=="value"&&"defaultValue"in p||i=="checked"&&"defaultChecked"in p||K(t,i,null,g,r);for(i in p)g=p[i],i=="children"?s=g:i=="dangerouslySetInnerHTML"?y=g:i=="value"?k=g:i=="checked"?f=g:c&&typeof g!="function"||u[i]===g||K(t,i,g,u[i],r);y?(c||m&&(y.__html==m.__html||y.__html==t.innerHTML)||(t.innerHTML=y.__html),e.__k=[]):(m&&(t.textContent=""),(h=="foreignObject"||r=="http://www.w3.org/1998/Math/MathML"&&Qe.test(h))&&(r="http://www.w3.org/1999/xhtml"),Me(b,s,e,n,o,r,a,_,a?a[0]:n.__k&&O(n,0),c,l),a&&a.some(I)),c&&h!="textarea"||(i="value",h=="progress"&&k==null?t.removeAttribute(i):k==null||k===t[i]&&(h!="progress"||k)||K(t,i,k,u[i],r),i="checked",f!=null&&f!=t[i]&&K(t,i,f,u[i],r))}else u===p||c&&t.data==p||(t.data=p);return t}function ue(t,e,n,o){try{typeof t=="function"?e?e.__x=t(e)||1:o&&(o=o.__c||o.__e)&&(e=o.__x)&&(o.__x=null,typeof e=="function"?e():t(null)):t.current=e}catch(r){v.__e(r,n)}}function fe(t,e,n){var o,r,a,_;if(v.unmount&&v.unmount(t),!(o=t.ref)||o.current&&o.current!=t.__e||ue(o,null,e,t),o=t.__c){if(o.componentWillUnmount)try{o.componentWillUnmount()}catch(c){v.__e(c,e)}o.__P=o.__n=null}if(o=t.__k)for(_=0;_<o.length;_++)o[_]&&fe(o[_],e,typeof t.type!="function"||n&&!t.props.__P);n||((o=t.__c)&&(o=o.__z)&&(r=J(o,a=[]))&&(o==t.__e&&a.some(I),I(r),I(o)),I(t.__e)),t.__e=t.__c=t.__=null}function tt(t,e,n){return this.constructor(t,n)}function Ne(t,e){var n,o,r,a;v.__&&v.__(t,e),e.nodeType==9&&(e=e.documentElement),o=(n=t&&32&t.__u)?null:e.__k,e.__k=G(D,{children:[t]}),r=[],a=[],le(e,e.__k,o||Z,Z,e.namespaceURI,o?null:e.firstChild?Se.call(e.childNodes):null,r,o?o.__e:e.firstChild,n,a),Le(r,e.__k,a),e.__k.props.children=null}v={__e:function(t,e,n,o){for(var r,a,_;e=e.__;)if((r=e.__c)&&(e=r.__v)&&!(1&r.__g)){r.__g|=4;try{if((_=(a=r.constructor)&&a.getDerivedStateFromError)&&r.setState(a.getDerivedStateFromError(t)),r.componentDidCatch&&(r.componentDidCatch(t,o||{}),_=1),_&&8&r.__g)return void(r.__g|=2)}catch(c){t=c}}throw Y=0,t}},we=0,Xe=function(t){return t!=null&&t.constructor===W},Q.prototype.setState=function(t,e){var n=this.__s;n&&n!=this.state||(n=this.__s=B({},this.state)),typeof t=="function"&&(t=t(B({},n),this.props)),t&&(B(n,t),this.__v&&(e&&this.__k.push(e),ve(this)))},Q.prototype.forceUpdate=function(t){this.__v&&(this.__g|=4,t&&this.__h.push(t),ve(this))},Q.prototype.render=D,U=[],Y=0,ke=function(t,e){return t.__v.__b-e.__v.__b},X=Symbol(),Ce=/(PointerCapture)$|Capture$/i,_e=0,ce={},Ge=0;var We,M,Re,de=Object.is,F=0,ze=[],te=[],C=v,He=C.__r,Ue=C.diffed,De=C.__c,Ie=C.unmount;function ne(t){var e=We++;C.__h&&C.__h(M,e,F||t),F=0;var n=M.__H||(M.__H={__:[],__h:[]});return n.__[e]||(n.__[e]={})}function oe(t){return F=1,nt(Ve,t)}function nt(t,e,n){var o,r=ne(2);return r.t=t,r.__c||(r.__=[n?n(e):Ve(void 0,e),function(a){var _=(r.__N||r.__)[0],c=r.t(_,a);de(_,c)||(r.__N=[c,r.__[1]],r.__c.setState({}))}],r.__c=M,M.__f||(M.__f=!0,M.shouldComponentUpdate=(o=M.shouldComponentUpdate,function(a,_,c){var l=this.__H;if(!l)return!0;var b=!1,i=this.props!=a;if(l.__.some(function(m){m.__N&&(b=!0,de(m.__[0],m.__N[0])||(i=!0))}),o){var y=o.call(this,a,_,c);return b?y||i:y}return!b||i}))),r.__}function re(t,e){var n=ne(3);!C.__s&&he(n.__H,e)&&(n.__P=!0,n.__=t,n.u=e,M.__H.__h.push(n))}function Fe(t,e){var n=ne(4);!C.__s&&he(n.__H,e)&&(n.__P=!1,n.__=t,n.u=e,M.__h.push(n))}function $(t){return F=5,$e(function(){return{current:t}},[])}function $e(t,e){var n=ne(7);return he(n.__H,e)&&(n.__=t(),n.__H=e),n.__}function j(t,e){return F=8,$e(function(){return t},e)}function je(t){for(var e,n=[],o=function(){try{z(e)}catch(r){t?C.__e(r,{__:(e=e.__P)&&e.__v}):(e.__c=function(){throw r},n.push(e))}};e=te.shift();)o();te=n}function ot(){var t;do for(je(1);t=ze.shift();){var e=t.__H;if(t.__P&&e)try{e.__h.some(z),e.__h.some(pe),e.__h=[]}catch(n){e.__h=[],C.__e(n,t.__v)}}while(te.length)}C.__k=je,C.__r=function(t){He&&He(t);var e=t.__c,n=e.__H;n&&(M==e?e.__h=[]:(n.__h.some(z),n.__h.some(pe)),n.__h=[],n.__.some(function(o){o.__N&&(o.__=o.__N),o.u=o.__N=void 0})),M=e,We=0},C.diffed=function(t){Ue&&Ue(t);var e=t.__c;e&&e.__H&&(e.__H.__h.length&&Oe(ze.push(e)),e.__H.__.some(function(n){n.u&&(n.__H=n.u)})),M=null},C.__c=function(t,e){e.some(function(n){try{n.__h.some(z),n.__h=n.__h.filter(function(o){return!o.__||pe(o)})}catch(o){n.__h=[function(){throw o}]}}),De&&De(t,e)},C.unmount=function(t){Ie&&Ie(t);var e,n,o=t.__c;o&&o.__H&&(o.__H.__.some(function(r){try{if(r.__P&&r.__c){if(n===void 0){for(n=t.__;n&&(!n.__c||!n.__c.__P);)n=n.__;n=n&&n.__c}r.__P=n,Oe(te.push(r))}else z(r)}catch(a){e=a}}),o.__H=void 0,e&&C.__e(e,o.__v))};var Be=typeof requestAnimationFrame=="function";function rt(t){var e=function(){clearTimeout(n),Be&&cancelAnimationFrame(o),setTimeout(t)},n=setTimeout(e,35),o=Be&&requestAnimationFrame(e)}function Oe(t){t!=1&&Re==C.requestAnimationFrame||((Re=C.requestAnimationFrame)||rt)(ot)}function z(t){var e=t.__c;typeof e=="function"&&(t.__c=void 0,e())}function pe(t){t.__c=t.__()}function he(t,e){return!t||t.length!=e.length||e.some(function(n,o){return!de(n,t[o])})}function Ve(t,e){return typeof e=="function"?e(t):e}function me(t){if(!t)return!1;if(t.isContentEditable)return!0;let e=typeof t.tagName=="string"?t.tagName.toUpperCase():"";return e==="INPUT"||e==="TEXTAREA"||e==="SELECT"?!0:typeof t.closest=="function"?!!t.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'):!1}function ae(t,e,n,o=12){let r=Math.max(n?.width??1024,o*2+1),a=Math.max(n?.height??768,o*2+1),_=Math.min(e?.width??320,r-o*2),c=Math.min(e?.height??180,a-o*2),l=Number.isFinite(t?.left)?t.left:o,b=Math.max(o,r-_-o),i=Math.min(Math.max(o,l),b),y=(Number.isFinite(t?.bottom)?t.bottom:o)+8,m=(Number.isFinite(t?.top)?t.top:o)-c-8,s=y;y+c>a-o&&m>=o&&(s=m);let g=Math.max(o,a-c-o);return s=Math.min(Math.max(o,s),g),{x:Math.round(i),y:Math.round(s)}}function qe(t,e,n=320){if(typeof t!="string"||typeof e!="string")return"";let o=e.trim(),r=t.replace(/\s+/g," ").trim();if(!o||!r)return"";let a=r.toLowerCase().indexOf(o.toLowerCase());if(a===-1)return"";let _=i=>/[.!?,;]/.test(r[i])&&(i+1>=r.length||/\s/.test(r[i+1])),c=0;for(let i=a-1;i>=0;i--)if(_(i)){c=i+1;break}let l=r.length;for(let i=a+o.length;i<r.length;i++)if(_(i)){l=/[,;]/.test(r[i])?i:i+1;break}let b=r.slice(c,l).trim();return b.length<=n?b:`${b.slice(0,n-1).trimEnd()}\u2026`}function V(t){if(typeof t!="string")return!1;let e=t.trim().replace(/\s+/g," ");return!e||e.length>120?!1:e.split(" ").length<=6}var Ke=`:host {
  all: initial;
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483647;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: 14px;
  line-height: 1.45;
  color: #122a2a;
}

*, *::before, *::after {
  box-sizing: border-box;
}

.fm-trigger {
  position: fixed;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border: 2px solid #122a2a;
  background: #ff9f1c;
  color: #122a2a;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 3px 3px 0 0 #122a2a;
}

.fm-trigger:hover {
  background: #ffbf69;
}

.fm-popover {
  position: fixed;
  pointer-events: auto;
  width: min(340px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  overflow-y: auto;
  background: #ffffff;
  color: #122a2a;
  border: 2px solid #122a2a;
  box-shadow: 4px 4px 0 0 #122a2a;
  padding: 12px;
  display: grid;
  gap: 8px;
}

.fm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid #86d8d0;
  padding-bottom: 6px;
}

.fm-title {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #0d6e66;
}

.fm-close {
  border: 1.5px solid #122a2a;
  background: #f2fcfb;
  color: #122a2a;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  padding: 3px 7px;
  cursor: pointer;
}

.fm-source-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: flex-start;
  gap: 6px;
}

.fm-source {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #122a2a;
  word-break: break-word;
}

.fm-ipa {
  font-family: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  color: #345454;
}

.fm-translation {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #0d6e66;
  background: #f2fcfb;
  border-left: 3px solid #2ec4b6;
  padding: 6px 8px;
  word-break: break-word;
}

.fm-senses {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.fm-sense-btn {
  border: 1.5px solid #122a2a;
  background: #f2fcfb;
  color: #122a2a;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.3;
  padding: 3px 7px;
  cursor: pointer;
  text-align: left;
}

.fm-sense-btn:hover {
  background: #ffefd6;
}

.fm-sense-btn.is-active {
  background: #0d6e66;
  color: #ffffff;
  font-weight: 600;
}

.fm-edit-meaning {
  width: 100%;
  border: 1.5px solid #122a2a;
  background: #ffffff;
  color: #122a2a;
  font-family: inherit;
  font-size: 12.5px;
  padding: 5px 8px;
}

.fm-edit-meaning:focus-visible {
  outline: 2px solid #0d6e66;
  outline-offset: 1px;
}

.fm-context-box {
  display: grid;
  gap: 4px;
  background: #f8fbfb;
  border-left: 2px solid #86d8d0;
  padding: 6px 8px;
}

.fm-context {
  margin: 0;
  font-size: 12px;
  color: #345454;
  font-style: italic;
  word-break: break-word;
}

.fm-context-translation {
  margin: 0;
  font-size: 12px;
  color: #122a2a;
  word-break: break-word;
}

.fm-context-label {
  font-weight: 700;
  color: #0d6e66;
}

.fm-status {
  margin: 0;
  font-size: 13px;
  color: #345454;
}

.fm-error {
  margin: 0;
  font-size: 12.5px;
  color: #a31c2c;
  background: #fff1f2;
  border-left: 3px solid #a31c2c;
  padding: 6px 8px;
}

.fm-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 2px;
}

.fm-btn {
  border: 1.5px solid #122a2a;
  background: #ffffff;
  color: #122a2a;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 9px;
  cursor: pointer;
  box-shadow: 2px 2px 0 0 #122a2a;
}

.fm-btn:hover:not(:disabled) {
  background: #ffefd6;
}

.fm-btn:disabled {
  opacity: 0.65;
  cursor: default;
}

.fm-btn-primary {
  background: #ff9f1c;
  color: #122a2a;
}

.fm-btn-primary:hover:not(:disabled) {
  background: #ffbf69;
}

.fm-btn-saved {
  background: #cbf3f0;
  color: #0d6e66;
}

@media (prefers-color-scheme: dark) {
  :host {
    color: #f4fffe;
  }

  .fm-popover {
    background: #102a2d;
    color: #f4fffe;
    border-color: #7ee3d9;
    box-shadow: 4px 4px 0 0 #051314;
  }

  .fm-header {
    border-bottom-color: #2c6767;
  }

  .fm-title {
    color: #7ee3d9;
  }

  .fm-close {
    background: #173a3e;
    color: #f4fffe;
    border-color: #7ee3d9;
  }

  .fm-source {
    color: #f4fffe;
  }

  .fm-ipa {
    color: #b7dedb;
  }

  .fm-translation {
    background: #173a3e;
    color: #8cebe1;
    border-left-color: #2ec4b6;
  }

  .fm-sense-btn {
    background: #173a3e;
    color: #f4fffe;
    border-color: #7ee3d9;
  }

  .fm-sense-btn:hover {
    background: #224f54;
  }

  .fm-sense-btn.is-active {
    background: #2ec4b6;
    color: #122a2a;
    border-color: #f4fffe;
  }

  .fm-edit-meaning {
    background: #143337;
    color: #f4fffe;
    border-color: #7ee3d9;
  }

  .fm-edit-meaning:focus-visible {
    outline-color: #ffbf69;
  }

  .fm-context-box {
    background: #143337;
    border-left-color: #2c6767;
  }

  .fm-context,
  .fm-status {
    color: #b7dedb;
  }

  .fm-context-translation {
    color: #e6fffe;
  }

  .fm-context-label {
    color: #7ee3d9;
  }

  .fm-error {
    background: #3a181d;
    color: #ffb8c0;
    border-left-color: #ff6b7a;
  }

  .fm-btn {
    background: #173a3e;
    color: #f4fffe;
    border-color: #7ee3d9;
    box-shadow: 2px 2px 0 0 #051314;
  }

  .fm-btn:hover:not(:disabled) {
    background: #224f54;
  }

  .fm-btn-primary {
    background: #ff9f1c;
    color: #122a2a;
    border-color: #122a2a;
  }

  .fm-btn-saved {
    background: #0d6e66;
    color: #ffffff;
  }
}

`;var st=Symbol.for("pv"),it=0;function x(t,e,n,o,r,a){e||(e={});var _,c,l=e;if("ref"in l&&typeof t!="function")for(c in l={},e)c=="ref"?_=e[c]:l[c]=e[c];var b={type:t,props:l,key:n,ref:_,__k:null,__:null,__b:0,__e:null,__c:null,constructor:st,__v:--it,__i:-1,__u:0};return(r||a)&&(b.__source=r,b.__self=a),v.vnode&&v.vnode(b),b}var q="freshmind-translate-root",ct=1e3,se=null;function be(){let t=se||document.getElementById(q);return t&&!t.isConnected&&(document.documentElement||document.body)?.appendChild(t),t}function T(t,e){try{return chrome.i18n?.getMessage?.(t)||e}catch{return e}}function _t(t){if(!(!t||typeof window.speechSynthesis>"u"))try{window.speechSynthesis.cancel();let e=new SpeechSynthesisUtterance(t);e.lang="en-US",e.rate=.95,window.speechSynthesis.speak(e)}catch{}}function ge(){let t=window.getSelection?.();if(!t||t.rangeCount===0||t.isCollapsed)return null;let e=t.toString().trim();if(!e)return null;let n=t.anchorNode?.nodeType===1?t.anchorNode:t.anchorNode?.parentElement;if(me(n))return null;let r=t.getRangeAt(0).getBoundingClientRect(),a={left:r.left||24,top:r.top||24,bottom:r.bottom||48},c=(n?.closest?.("p, li, blockquote, div, article, section, h1, h2, h3, h4, td")||n)?.textContent||"",l=V(e)?qe(c,e):"";return{text:e,rect:a,contextSentence:l}}function lt(){let[t,e]=oe(null),[n,o]=oe(null),[r,a]=oe(!1),_=$(null),c=$(null),l=$(null),b=$(null);Fe(()=>{let f=b.current;if(!f||!n)return;let d=f.getBoundingClientRect(),u=ae(n.anchorRect||{left:n.pos.x,top:n.pos.y,bottom:n.pos.y},{width:d.width,height:d.height},{width:window.innerWidth,height:window.innerHeight});(u.x!==n.pos.x||u.y!==n.pos.y)&&o(p=>p?{...p,pos:u}:null)},[n]);let i=j(()=>{_.current&&(clearTimeout(_.current),_.current=null)},[]),y=j(()=>{c.current&&(clearTimeout(c.current),c.current=null)},[]),m=j(()=>{i(),y(),e(null),o(null),a(!1)},[i,y]),s=j(async({text:f,rect:d,contextSentence:u=""})=>{let p=typeof f=="string"?f.trim():"";if(!p)return;be(),i(),y(),e(null),a(!1);let h=ae(d||{left:24,top:24,bottom:48},{width:340,height:210},{width:window.innerWidth,height:window.innerHeight});if([...p].length>ct){o({text:p,contextSentence:u,contextTranslation:"",anchorRect:d||{left:24,top:24,bottom:48},pos:h,loading:!1,translation:"",ipa:"",senses:[],selectedPos:"",editableMeaning:"",error:T("translateTooLong","Selection exceeds 1,000 characters."),saved:!1});return}o({text:p,contextSentence:u,contextTranslation:"",anchorRect:d||{left:24,top:24,bottom:48},pos:h,loading:!0,translation:"",ipa:"",senses:[],selectedPos:"",editableMeaning:"",error:"",saved:!1});try{let w=await chrome.runtime.sendMessage({type:"TRANSLATE_REQUEST",text:p,contextSentence:u});if(!w?.ok){let S=w?.errorCode,E=S==="BUILTIN_UNAVAILABLE"?T("translateUnavailable","Chrome on-device Translator is unavailable."):S==="TOO_LONG"?T("translateTooLong","Selection exceeds 1,000 characters."):T("translateError","Could not translate this selection.");o(P=>P?{...P,loading:!1,error:E}:null);return}let N=!1;if(V(p))try{N=!!(await chrome.runtime.sendMessage({type:"VOCAB_CHECK",word:p}))?.saved}catch{N=!1}let R=Array.isArray(w.result?.senses)?w.result.senses:[],L=w.result?.translatedText||"";o(S=>S?{...S,loading:!1,translation:L,ipa:w.result?.ipa||"",senses:R,selectedPos:R[0]?R[0][0]:"",editableMeaning:L,contextTranslation:w.result?.contextTranslation||"",detectedSourceLang:w.result?.detectedSourceLang||"en",saved:N}:null)}catch{o(w=>w?{...w,loading:!1,error:T("translateError","Could not translate this selection.")}:null)}},[i,y]);re(()=>{let f=d=>{if(d?.type==="OPEN_TRANSLATE_POPOVER"){let u=ge();s({text:d.text||u?.text||"",rect:u?.rect||{left:24,top:24,bottom:48},contextSentence:u?.contextSentence||""})}else if(d?.type==="TRANSLATE_ACTIVE_SELECTION"){let u=ge();u&&s(u)}};return chrome.runtime?.onMessage?.addListener(f),()=>{chrome.runtime?.onMessage?.removeListener(f)}},[s]),re(()=>{let f=!0;(async()=>{try{let p=await chrome.storage?.local?.get?.("settings");f&&p?.settings?.translate&&(l.current=p.settings.translate)}catch{}})();let u=(p,h)=>{h==="local"&&p?.settings&&(l.current=p.settings.newValue?.translate??null)};return chrome.storage?.onChanged?.addListener?.(u),()=>{f=!1,chrome.storage?.onChanged?.removeListener?.(u)}},[]),re(()=>{let f=async()=>{if(l.current!==null)return l.current;try{let w=(await chrome.storage?.local?.get?.("settings"))?.settings?.translate??null;return l.current=w,w}catch{return null}},d=h=>{h.key==="Escape"&&m()},u=h=>{let w=document.getElementById(q)||se;if(!w){y();return}(h.composedPath?.()||[]).includes(w)||m()},p=async h=>{if(typeof h.button=="number"&&h.button!==0)return;let w=document.getElementById(q)||se,N=h.composedPath?.()||[];if(w&&N.includes(w)||me(h.target))return;let R=async()=>{let S=ge();if(!S)return!1;if(h.altKey)return s(S),!0;let E=await f();if(E?.enabled===!1||E?.triggerMode!=="selection-icon")return!1;be();let P=ae(S.rect,{width:92,height:34},{width:window.innerWidth,height:window.innerHeight});return e({...S,pos:P}),!0};await R()||(y(),c.current=setTimeout(()=>{c.current=null,R()},0))};return window.addEventListener("keydown",d),window.addEventListener("pointerdown",u),window.addEventListener("mouseup",p,{capture:!0}),window.addEventListener("dblclick",p,{capture:!0}),()=>{i(),y(),window.removeEventListener("keydown",d),window.removeEventListener("pointerdown",u),window.removeEventListener("mouseup",p,{capture:!0}),window.removeEventListener("dblclick",p,{capture:!0})}},[i,y,m,s]);async function g(){if(n?.translation)try{await navigator.clipboard.writeText(n.translation),a(!0)}catch{a(!1)}}async function k(){if(!(!n?.translation||n.saved))try{(await chrome.runtime.sendMessage({type:"VOCAB_SAVE",entry:{word:n.text,translation:(n.editableMeaning||n.translation).trim(),ipa:n.ipa||"",pos:n.selectedPos||"",contextSentence:n.contextSentence||"",sourceTitle:document.title||"",sourceUrl:window.location.href||"",sourceLang:n.detectedSourceLang||"en"}}))?.ok&&o(d=>d?{...d,saved:!0}:null)}catch{}}return x(D,{children:[t&&!n&&x("button",{type:"button",class:"fm-trigger",style:{left:`${t.pos.x}px`,top:`${t.pos.y}px`},onMouseEnter:()=>{i(),_.current=setTimeout(()=>{_.current=null;try{chrome.runtime.sendMessage({type:"TRANSLATE_PREWARM",text:t.text,contextSentence:t.contextSentence})?.catch?.(()=>{})}catch{}},120)},onMouseLeave:i,onClick:()=>{s(t)},children:T("translateTitle","Translate")}),n&&x("section",{ref:b,class:"fm-popover",role:"dialog","aria-label":T("translateTitle","FreshMind Translate"),style:{left:`${n.pos.x}px`,top:`${n.pos.y}px`},children:[x("div",{class:"fm-header",children:[x("h2",{class:"fm-title",children:T("translateTitle","FreshMind Translate")}),x("button",{type:"button",class:"fm-close","aria-label":T("translateClose","Close translation"),onClick:m,children:"\xD7"})]}),x("div",{class:"fm-source-row",children:[x("p",{class:"fm-source",children:n.text}),n.ipa&&x("span",{class:"fm-ipa",children:n.ipa})]}),n.loading&&x("p",{class:"fm-status",children:T("translateLoading","Translating...")}),n.error&&x("p",{class:"fm-error",role:"alert",children:n.error}),n.translation&&x("p",{class:"fm-translation",children:n.translation}),n.senses?.length>0&&x("div",{class:"fm-senses",role:"group","aria-label":T("translateDictBadge","Dictionary"),children:n.senses.map(([f,d],u)=>{let p=n.selectedPos===f&&n.editableMeaning===d;return x("button",{type:"button",class:`fm-sense-btn${p?" is-active":""}`,"aria-pressed":p,onClick:()=>o(h=>h?{...h,editableMeaning:d,selectedPos:f}:null),children:["(",f,") ",d]},`${f}-${u}`)})}),n.translation&&V(n.text)&&x("input",{type:"text",class:"fm-edit-meaning","aria-label":T("translateEditMeaning","Meaning to save"),value:n.editableMeaning,onInput:f=>{let d=f.currentTarget.value;o(u=>u?{...u,editableMeaning:d}:null)}}),n.contextSentence&&x("div",{class:"fm-context-box",children:[x("p",{class:"fm-context",children:["\u201C",n.contextSentence,"\u201D"]}),n.contextTranslation&&x("p",{class:"fm-context-translation",children:[x("span",{class:"fm-context-label",children:[T("translateContextLabel","In context"),":"]})," ",n.contextTranslation]})]}),x("div",{class:"fm-actions",children:[x("button",{type:"button",class:"fm-btn",onClick:()=>_t(n.text),children:T("translateListen","Listen")}),n.translation&&x("button",{type:"button",class:"fm-btn",onClick:g,children:r?T("translateCopied","Copied"):T("translateCopy","Copy")}),n.translation&&V(n.text)&&x("button",{type:"button",class:`fm-btn ${n.saved?"fm-btn-saved":"fm-btn-primary"}`,disabled:n.saved,onClick:k,children:n.saved?T("translateSavedWord","Saved \u2713"):T("translateSaveWord","Save word")})]})]})]})}function ut(){if(window.__freshmindTranslateMounted){let r=be();if(r?.isConnected&&r.shadowRoot)return}window.__freshmindTranslateMounted=!0;let t=document.getElementById(q);t||(t=document.createElement("div"),t.id=q,(document.documentElement||document.body).appendChild(t)),se=t;let e=t.shadowRoot||t.attachShadow({mode:"open"}),n=document.createElement("style");n.textContent=Ke;let o=document.createElement("div");e.replaceChildren(n,o),Ne(x(lt,{}),o)}ut();})();
