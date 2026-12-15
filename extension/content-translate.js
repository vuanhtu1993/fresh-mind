(()=>{var b,ye,qe,N,oe,X,xe,j,we,ae,re,Ke,O=Symbol.for("pv"),G={},Q=[],Xe=/^m(i|n|o|s|text|space)$/,ke=Array.isArray,Ce=Q.slice,D=Object.assign;function H(t){t&&t.parentNode&&t.remove()}function V(t,e,n,o,i){var a={type:t,props:e,key:n,ref:o,__k:null,__:null,__b:0,__e:null,__c:null,constructor:O,__v:i||++ye,__i:-1,__u:0};return!i&&b.vnode&&b.vnode(a),a}function R(t){return t.children}function q(t,e){this.props=t,this.context=e,this.__g=0}function I(t,e){if(e!=null){for(var n;e<t.__k.length;e++)if((n=t.__k[e])&&n.__e)return n.__e;if(typeof t.type!="function"||t.props.__P)return null}return t.__&&I(t.__,t.__i+1)}function be(t){(8&t.__g||(t.__g|=8,N.push(t),X++))&&oe==b.debounceRendering||((oe=b.debounceRendering)||queueMicrotask)(Te)}function Te(){try{for(var t,e,n,o,i,a,c,_=1;N.length;)if(b.__k&&b.__k(),N.length>_&&N.sort(xe),t=N.shift(),_=N.length,t&&8&t.__g&&(i=t.__P)&&(o=(e=t.__v).__e,a=[],c=[],(n=D({constructor:O},e)).__v=e.__v+1,b.vnode&&b.vnode(n),ie(i,n,e,t.__n,i.namespaceURI,32&e.__u?[o]:null,a,o||I(e),32&e.__u,c),n.__v=e.__v,n.__.__k[n.__i]=n,Pe(a,n,c),e.__=e.__e=null,n.__e!=o))for(;(n=n.__)&&n.__c&&!n.props.__P;)n.__e=null,n.__k.some(function(l){return l&&(n.__e=l.__e)})}finally{(X=N.length)&&(oe||queueMicrotask)(Te)}}function Se(t,e,n,o,i,a,c,_,l,h,s){var y,g,r,f,p,u,m,d=o.__k||Q;for(ke(e)||(e=[e]),l=Ge(n,e,d,l,u=e.length),y=0;y<u;y++)(r=n.__k[y])!=null&&(g=~r.__i&&d[r.__i]||G,r.__i=y,m=ie(t,r,g,i,a,c,_,l,h,s),f=r.__e,(g.ref!=r.ref||8&g.__u)&&(g.ref&&se(g.ref,null,r,g),r.ref&&s.push(r.ref,r.__c||f,r)),p=p||f,!(4&r.__u)||r.__v&&l&&l==g.__e&&typeof r.type=="function"?typeof r.type=="function"&&m!==void 0?l=m:f&&(l=f.nextSibling):l=Me(r,l,t,!g.__v),g.__&&(g.__=g.__e=null),r.__u&=-21);return n.__e=p,l}function Ge(t,e,n,o,i){var a,c,_,l,h,s,y,g,r,f=n.length,p=f,u=0,m=0,d=t.__k=Array(i);for(a=0;a<i;a++)(c=e[a])!=null&&typeof c!="boolean"&&typeof c!="function"?(typeof c!="object"||c.constructor===String?c=d[a]=V(null,c):ke(c)?c=d[a]=V(R,{children:c}):c.constructor===O&&c.__b?c=d[a]=V(c.type,c.props,c.key,c.ref,c.__v):d[a]=c,l=a+u,c.__=t,c.__b=t.__b+1,_=null,~(h=c.__i=Qe(c,n,l,p))&&(p--,(_=n[h])&&(_.__u|=2)),_&&_.__v?(c.__u|=16,h==l-1?u--:h==l+1?u++:h!=l&&(h>l?u--:u++,m=1)):(~h||(i>f?u--:i<f&&u++),typeof c.type!="function"&&(c.__u|=4))):d[a]=null;if(m){for(s=[],y=[],a=0;a<i;a++)if((c=d[a])&&16&c.__u){for(u=0,g=s.length;u<g;)s[r=u+g>>1]<c.__i?u=r+1:g=r;s[u]=c.__i,y[a]=u+1}for(u=s.length;a--;)y[a]&&(y[a]==u?u--:d[a].__u|=4)}if(p)for(a=0;a<f;a++)!(_=n[a])||2&_.__u||(_.__e==o&&(o=I(_)),_e(_,_));return o}function Me(t,e,n,o){var i,a,c,_,l;if(typeof t.type=="function"){if(t.props.__P)return e;if(i=t.__k)for(a=0;a<i.length;a++)(c=i[a])&&(c.__=t,e=Me(c,e,n,!1));return e}for(e&&!e.parentNode&&(e=I(t))&&!e.parentNode&&(e=null),_=t.__e,l=e;l&&l.nodeType==8;)l=l.nextSibling;for(_!=l&&(!o&&n.moveBefore&&_.parentNode?n.moveBefore(_,e):n.insertBefore(_,e||null)),e=_;(e=e&&e.nextSibling)&&e.nodeType==8&&!e.data.startsWith("$s"););return e}function Qe(t,e,n,o){var i,a=t.key,c=t.type,_=e[n],l=_&&!(2&_.__u);if(_===null&&a==null||l&&a==_.key&&c==_.type)return n;if(o>(l?1:0)){for(i=n-1;i>=0;i--)if((_=e[i])&&!(2&_.__u)&&a==_.key&&c==_.type)return i;for(i=n+1;i<e.length;i++)if((_=e[i])&&!(2&_.__u)&&a==_.key&&c==_.type)return i}return-1}function ve(t,e,n){n==null&&(n=""),e[0]=="-"?t.setProperty(e,n):t[e]=n}function $(t,e,n,o,i){var a,c;if(e=="style")if(typeof n=="string")t.style.cssText=n;else{if(typeof o=="string"&&(t.style.cssText=o=""),o)for(e in o)n&&e in n||ve(t.style,e);if(n)for(e in n)o&&n[e]===o[e]||ve(t.style,e,n[e])}else if(e[0]=="o"&&e[1]=="n")typeof n!="function"&&(n=null),(t.__e||(t.__e={}))[e]=n,n&&typeof o=="function"||(c=re[e]||(re[e]=Je(e)),(t.__a||(t.__a={}))[e]=ae,a=e!=(e=e.replace(we,"$1")),(e=e.slice(2))[0]<"a"&&(e=e.toLowerCase()),n?t.addEventListener(e,c,a):t.removeEventListener(e,c,a));else{if(i=="http://www.w3.org/2000/svg")e=e.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(e!="width"&&e!="height"&&e!="href"&&e!="list"&&e!="form"&&e!="tabIndex"&&e!="download"&&e!="rowSpan"&&e!="colSpan"&&e!="role"&&e!="popover"&&e in t)try{return void(t[e]=n??"")}catch{}if(typeof n=="function")return;n==null||n===!1&&e[4]!="-"?t.removeAttribute(e):t.setAttribute(e,e=="popover"&&n==1?"":n)}}function Je(t){return function(e){var n=this.__e;if(n){if(n=n[t],e[j]==null)e[j]=ae++;else if(e[j]<this.__a[t])return;return n(b.event?b.event(e):e)}}}function ie(t,e,n,o,i,a,c,_,l,h){var s,y,g,r,f,p,u,m,d,x,v,A,E,F,M,me,L,U,P=e.type;if(e.constructor!==O)return null;128&n.__u&&(l=32&n.__u,s=n.__c.__z)&&(e.__u|=l,y=a=[],s.nodeType==8?_=K(s,a):a.push(s),_=a[0]||_),(s=b.__b)&&s(e);e:if(typeof P=="function"){g=c.length;try{if(m=e.props,d=(s=P.prototype)&&s.render,x=(s=P.contextType)&&o[s.__c],v=s?x?x.props.value:s.__:o,(r=n.__c)?(e.__c=r,2&r.__g&&(r.__g|=1)):(d?e.__c=r=new P(m,v):(e.__c=r=new q(m,v),r.constructor=P,r.render=Ze),x&&x.sub(r),r.state||(r.state={}),r.__n=o,r.__g|=8,r.__h=[],r.__k=[]),d&&(r.__s||(r.__s=r.state),P.getDerivedStateFromProps&&(r.__s==r.state&&(r.__s=D({},r.__s)),D(r.__s,P.getDerivedStateFromProps(m,r.__s)))),f=r.props,p=r.state,r.__v=e,n.__c){if(m!==f&&d&&!P.getDerivedStateFromProps&&r.componentWillReceiveProps&&r.componentWillReceiveProps(m,v),e.__v==n.__v&&!(8&r.__g)||!(4&r.__g)&&r.shouldComponentUpdate&&r.shouldComponentUpdate(m,r.__s,v)===!1){e.__v!=n.__v&&(r.props=m,r.state=r.__s,r.__g&=-9),e.__e=n.__e,e.__k=n.__k,e.__k.some(function(S){S&&(S.__=e)}),Q.push.apply(r.__h,r.__k),r.__k=[],r.__h.length&&c.push(r),_=I(n);break e}r.componentWillUpdate&&r.componentWillUpdate(m,r.__s,v),d&&r.componentDidUpdate&&r.__h.push(function(){r.componentDidUpdate(f,p,u)})}else d&&!P.getDerivedStateFromProps&&r.componentWillMount&&r.componentWillMount(),d&&r.componentDidMount&&r.__h.push(r.componentDidMount);r.context=v,r.props=m,r.__P=t,r.__g&=-5,A=b.__r,E=d?1:25;do r.__g&=-9,A&&A(e),s=r.render(r.props,r.state=r.__s,r.context);while(8&r.__g&&--E);d&&(Q.push.apply(r.__h,r.__k),r.__k=[]),r.state=r.__s,r.getChildContext&&(o=D({},o,r.getChildContext())),d&&n.__c&&r.getSnapshotBeforeUpdate&&(u=r.getSnapshotBeforeUpdate(f,p)),F=s&&s.type===R&&s.key==null?s.props.children:s,m.__P&&(s=_,i=(t=m.__P).namespaceURI,l=a=null,n.props&&n.props.__P!=t&&(n.__k.some(function(S){S&&_e(S,S)}),n.__k=null),_=n.__k&&I(n,0)),_=Se(t,F,e,n,o,i,a,c,_,l,h),m.__P&&(e.__e=null,_=s),e.__u&=-161,y&&y.some(H),r.__h.length&&c.push(r),1&r.__g&&(r.__g&=-4)}catch(S){if(c.length=g,e.__v=null,l||a)if(S&&S.then){if(e.__u|=128|l,a){for(~(L=a.indexOf(_||void 0))||(L=a.length);(U=a[L-1])&&U.nodeType==8;)L--;for(;L<a.length;L++)if(U=a[L])if(a[L]=null,M){if(U==me)break}else{if(U.nodeType!=8)break;U.data.startsWith("$s")&&(me=K(M=U))}}if(!M){for(;_&&_.nodeType==8&&_.nextSibling;)_=_.nextSibling;M=_}(s=K(M=e.__c.__z||(e.__c.__z=M)))?(e.__e=M,_=s):e.__e=_,_=_&&_.nextSibling}else a&&a.some(H);else e.__e=n.__e;e.__k||(e.__k=n.__k||[]),e.__k.some(function(ge){ge&&(ge.__=e)}),S&&S.then||Ee(e),(s=n.__c)&&s.__v!=e&&((e.__c=s).__v=e),b.__e(S,e,n)}}else _=e.__e=Ye(n.__e,e,n,o,i,a,c,l,h,t);return(s=b.diffed)&&s(e),_}function K(t,e){if(t&&t.nodeType==8&&t.data.startsWith("$s"))for(var n=1;t=t.nextSibling;){if(t.nodeType==8){if(t.data.startsWith("$s"))n++;else if(t.data.startsWith("/$s")&&!--n)return t}e&&e.push(t)}}function Ee(t){t&&(t.__c&&(t.__c.__g|=4),t.__k&&t.__k.some(Ee))}function Pe(t,e,n){for(var o=0;o<n.length;)se(n[o++],n[o++],n[o++]);b.__c&&b.__c(e,t),t.some(function(i){try{t=i.__h,i.__h=[],t.some(function(a){a.call(i)})}catch(a){b.__e(a,i.__v)}})}function Ye(t,e,n,o,i,a,c,_,l,h){var s,y,g,r,f,p,u,m,d=n.props||G,x=e.props,v=e.type;if(v=="svg"?i="http://www.w3.org/2000/svg":v=="math"?i="http://www.w3.org/1998/Math/MathML":i||(i="http://www.w3.org/1999/xhtml"),a){for(s=0;s<a.length;s++)if((f=a[s])&&(v?f.localName==v:f.nodeType==3)){t=f,a[s]=null;break}}if(!t){if(m=h.ownerDocument||document,!v)return m.createTextNode(x);t=m.createElementNS(i,v,x.is?x:h),_&&(b.__m&&b.__m(e,a),_=!1),a=null}if(v){if(h=v=="template"&&t.content||t,a=v=="textarea"&&x.defaultValue!=null?null:a&&Ce.call(h.childNodes),!_&&a)for(d={},s=0;s<t.attributes.length;s++)d[(f=t.attributes[s]).name]=f.value;for(s in d)f=d[s],s=="dangerouslySetInnerHTML"?g=f:s=="children"||s in x||s=="value"&&"defaultValue"in x||s=="checked"&&"defaultChecked"in x||$(t,s,null,f,i);for(s in x)f=x[s],s=="children"?r=f:s=="dangerouslySetInnerHTML"?y=f:s=="value"?p=f:s=="checked"?u=f:_&&typeof f!="function"||d[s]===f||$(t,s,f,d[s],i);y?(_||g&&(y.__html==g.__html||y.__html==t.innerHTML)||(t.innerHTML=y.__html),e.__k=[]):(g&&(t.textContent=""),(v=="foreignObject"||i=="http://www.w3.org/1998/Math/MathML"&&Xe.test(v))&&(i="http://www.w3.org/1999/xhtml"),Se(h,r,e,n,o,i,a,c,a?a[0]:n.__k&&I(n,0),_,l),a&&a.some(H)),_&&v!="textarea"||(s="value",v=="progress"&&p==null?t.removeAttribute(s):p==null||p===t[s]&&(v!="progress"||p)||$(t,s,p,d[s],i),s="checked",u!=null&&u!=t[s]&&$(t,s,u,d[s],i))}else d===x||_&&t.data==x||(t.data=x);return t}function se(t,e,n,o){try{typeof t=="function"?e?e.__x=t(e)||1:o&&(o=o.__c||o.__e)&&(e=o.__x)&&(o.__x=null,typeof e=="function"?e():t(null)):t.current=e}catch(i){b.__e(i,n)}}function _e(t,e,n){var o,i,a,c;if(b.unmount&&b.unmount(t),!(o=t.ref)||o.current&&o.current!=t.__e||se(o,null,e,t),o=t.__c){if(o.componentWillUnmount)try{o.componentWillUnmount()}catch(_){b.__e(_,e)}o.__P=o.__n=null}if(o=t.__k)for(c=0;c<o.length;c++)o[c]&&_e(o[c],e,typeof t.type!="function"||n&&!t.props.__P);n||((o=t.__c)&&(o=o.__z)&&(i=K(o,a=[]))&&(o==t.__e&&a.some(H),H(i),H(o)),H(t.__e)),t.__e=t.__c=t.__=null}function Ze(t,e,n){return this.constructor(t,n)}function Ae(t,e){var n,o,i,a;b.__&&b.__(t,e),e.nodeType==9&&(e=e.documentElement),o=(n=t&&32&t.__u)?null:e.__k,e.__k=V(R,{children:[t]}),i=[],a=[],ie(e,e.__k,o||G,G,e.namespaceURI,o?null:e.firstChild?Ce.call(e.childNodes):null,i,o?o.__e:e.firstChild,n,a),Pe(i,e.__k,a),e.__k.props.children=null}b={__e:function(t,e,n,o){for(var i,a,c;e=e.__;)if((i=e.__c)&&(e=i.__v)&&!(1&i.__g)){i.__g|=4;try{if((c=(a=i.constructor)&&a.getDerivedStateFromError)&&i.setState(a.getDerivedStateFromError(t)),i.componentDidCatch&&(i.componentDidCatch(t,o||{}),c=1),c&&8&i.__g)return void(i.__g|=2)}catch(_){t=_}}throw X=0,t}},ye=0,qe=function(t){return t!=null&&t.constructor===O},q.prototype.setState=function(t,e){var n=this.__s;n&&n!=this.state||(n=this.__s=D({},this.state)),typeof t=="function"&&(t=t(D({},n),this.props)),t&&(D(n,t),this.__v&&(e&&this.__k.push(e),be(this)))},q.prototype.forceUpdate=function(t){this.__v&&(this.__g|=4,t&&this.__h.push(t),be(this))},q.prototype.render=R,N=[],X=0,xe=function(t,e){return t.__v.__b-e.__v.__b},j=Symbol(),we=/(PointerCapture)$|Capture$/i,ae=0,re={},Ke=0;var Oe,T,Le,ce=Object.is,z=0,We=[],J=[],k=b,Ne=k.__r,Re=k.diffed,Ue=k.__c,He=k.unmount;function Y(t){var e=Oe++;k.__h&&k.__h(T,e,z||t),z=0;var n=T.__H||(T.__H={__:[],__h:[]});return n.__[e]||(n.__[e]={})}function Z(t){return z=1,et($e,t)}function et(t,e,n){var o,i=Y(2);return i.t=t,i.__c||(i.__=[n?n(e):$e(void 0,e),function(a){var c=(i.__N||i.__)[0],_=i.t(c,a);ce(c,_)||(i.__N=[_,i.__[1]],i.__c.setState({}))}],i.__c=T,T.__f||(T.__f=!0,T.shouldComponentUpdate=(o=T.shouldComponentUpdate,function(a,c,_){var l=this.__H;if(!l)return!0;var h=!1,s=this.props!=a;if(l.__.some(function(g){g.__N&&(h=!0,ce(g.__[0],g.__N[0])||(s=!0))}),o){var y=o.call(this,a,c,_);return h?y||s:y}return!h||s}))),i.__}function fe(t,e){var n=Y(3);!k.__s&&de(n.__H,e)&&(n.__P=!0,n.__=t,n.u=e,T.__H.__h.push(n))}function ze(t,e){var n=Y(4);!k.__s&&de(n.__H,e)&&(n.__P=!1,n.__=t,n.u=e,T.__h.push(n))}function ue(t){return z=5,Be(function(){return{current:t}},[])}function Be(t,e){var n=Y(7);return de(n.__H,e)&&(n.__=t(),n.__H=e),n.__}function ee(t,e){return z=8,Be(function(){return t},e)}function Fe(t){for(var e,n=[],o=function(){try{W(e)}catch(i){t?k.__e(i,{__:(e=e.__P)&&e.__v}):(e.__c=function(){throw i},n.push(e))}};e=J.shift();)o();J=n}function tt(){var t;do for(Fe(1);t=We.shift();){var e=t.__H;if(t.__P&&e)try{e.__h.some(W),e.__h.some(le),e.__h=[]}catch(n){e.__h=[],k.__e(n,t.__v)}}while(J.length)}k.__k=Fe,k.__r=function(t){Ne&&Ne(t);var e=t.__c,n=e.__H;n&&(T==e?e.__h=[]:(n.__h.some(W),n.__h.some(le)),n.__h=[],n.__.some(function(o){o.__N&&(o.__=o.__N),o.u=o.__N=void 0})),T=e,Oe=0},k.diffed=function(t){Re&&Re(t);var e=t.__c;e&&e.__H&&(e.__H.__h.length&&Ie(We.push(e)),e.__H.__.some(function(n){n.u&&(n.__H=n.u)})),T=null},k.__c=function(t,e){e.some(function(n){try{n.__h.some(W),n.__h=n.__h.filter(function(o){return!o.__||le(o)})}catch(o){n.__h=[function(){throw o}]}}),Ue&&Ue(t,e)},k.unmount=function(t){He&&He(t);var e,n,o=t.__c;o&&o.__H&&(o.__H.__.some(function(i){try{if(i.__P&&i.__c){if(n===void 0){for(n=t.__;n&&(!n.__c||!n.__c.__P);)n=n.__;n=n&&n.__c}i.__P=n,Ie(J.push(i))}else W(i)}catch(a){e=a}}),o.__H=void 0,e&&k.__e(e,o.__v))};var De=typeof requestAnimationFrame=="function";function nt(t){var e=function(){clearTimeout(n),De&&cancelAnimationFrame(o),setTimeout(t)},n=setTimeout(e,35),o=De&&requestAnimationFrame(e)}function Ie(t){t!=1&&Le==k.requestAnimationFrame||((Le=k.requestAnimationFrame)||nt)(tt)}function W(t){var e=t.__c;typeof e=="function"&&(t.__c=void 0,e())}function le(t){t.__c=t.__()}function de(t,e){return!t||t.length!=e.length||e.some(function(n,o){return!ce(n,t[o])})}function $e(t,e){return typeof e=="function"?e(t):e}function pe(t){if(!t)return!1;if(t.isContentEditable)return!0;let e=typeof t.tagName=="string"?t.tagName.toUpperCase():"";return e==="INPUT"||e==="TEXTAREA"||e==="SELECT"?!0:typeof t.closest=="function"?!!t.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'):!1}function te(t,e,n,o=12){let i=Math.max(n?.width??1024,o*2+1),a=Math.max(n?.height??768,o*2+1),c=Math.min(e?.width??320,i-o*2),_=Math.min(e?.height??180,a-o*2),l=Number.isFinite(t?.left)?t.left:o,h=Math.max(o,i-c-o),s=Math.min(Math.max(o,l),h),y=(Number.isFinite(t?.bottom)?t.bottom:o)+8,g=(Number.isFinite(t?.top)?t.top:o)-_-8,r=y;y+_>a-o&&g>=o&&(r=g);let f=Math.max(o,a-_-o);return r=Math.min(Math.max(o,r),f),{x:Math.round(s),y:Math.round(r)}}function je(t,e,n=320){if(typeof t!="string"||typeof e!="string")return"";let o=e.trim(),i=t.replace(/\s+/g," ").trim();if(!o||!i)return"";let a=i.toLowerCase().indexOf(o.toLowerCase());if(a===-1)return"";let c=s=>/[.!?,;]/.test(i[s])&&(s+1>=i.length||/\s/.test(i[s+1])),_=0;for(let s=a-1;s>=0;s--)if(c(s)){_=s+1;break}let l=i.length;for(let s=a+o.length;s<i.length;s++)if(c(s)){l=/[,;]/.test(i[s])?s:s+1;break}let h=i.slice(_,l).trim();return h.length<=n?h:`${h.slice(0,n-1).trimEnd()}\u2026`}function B(t){if(typeof t!="string")return!1;let e=t.trim().replace(/\s+/g," ");return!e||e.length>120?!1:e.split(" ").length<=6}var Ve=`:host {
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

`;var rt=Symbol.for("pv"),at=0;function w(t,e,n,o,i,a){e||(e={});var c,_,l=e;if("ref"in l&&typeof t!="function")for(_ in l={},e)_=="ref"?c=e[_]:l[_]=e[_];var h={type:t,props:l,key:n,ref:c,__k:null,__:null,__b:0,__e:null,__c:null,constructor:rt,__v:--at,__i:-1,__u:0};return(i||a)&&(h.__source=i,h.__self=a),b.vnode&&b.vnode(h),h}var ne="freshmind-translate-root",it=1e3;function C(t,e){try{return chrome.i18n?.getMessage?.(t)||e}catch{return e}}function st(t){if(!(!t||typeof window.speechSynthesis>"u"))try{window.speechSynthesis.cancel();let e=new SpeechSynthesisUtterance(t);e.lang="en-US",e.rate=.95,window.speechSynthesis.speak(e)}catch{}}function he(){let t=window.getSelection?.();if(!t||t.rangeCount===0||t.isCollapsed)return null;let e=t.toString().trim();if(!e)return null;let n=t.anchorNode?.nodeType===1?t.anchorNode:t.anchorNode?.parentElement;if(pe(n))return null;let i=t.getRangeAt(0).getBoundingClientRect(),a={left:i.left||24,top:i.top||24,bottom:i.bottom||48},_=(n?.closest?.("p, li, blockquote, div, article, section, h1, h2, h3, h4, td")||n)?.textContent||"",l=B(e)?je(_,e):"";return{text:e,rect:a,contextSentence:l}}function _t(){let[t,e]=Z(null),[n,o]=Z(null),[i,a]=Z(!1),c=ue(null),_=ue(null);ze(()=>{let r=_.current;if(!r||!n)return;let f=r.getBoundingClientRect(),p=te(n.anchorRect||{left:n.pos.x,top:n.pos.y,bottom:n.pos.y},{width:f.width,height:f.height},{width:window.innerWidth,height:window.innerHeight});(p.x!==n.pos.x||p.y!==n.pos.y)&&o(u=>u?{...u,pos:p}:null)},[n]);let l=ee(()=>{c.current&&(clearTimeout(c.current),c.current=null)},[]),h=ee(()=>{l(),e(null),o(null),a(!1)},[l]),s=ee(async({text:r,rect:f,contextSentence:p=""})=>{let u=typeof r=="string"?r.trim():"";if(!u)return;l(),e(null),a(!1);let m=te(f||{left:24,top:24,bottom:48},{width:340,height:210},{width:window.innerWidth,height:window.innerHeight});if([...u].length>it){o({text:u,contextSentence:p,contextTranslation:"",anchorRect:f||{left:24,top:24,bottom:48},pos:m,loading:!1,translation:"",ipa:"",senses:[],selectedPos:"",editableMeaning:"",error:C("translateTooLong","Selection exceeds 1,000 characters."),saved:!1});return}o({text:u,contextSentence:p,contextTranslation:"",anchorRect:f||{left:24,top:24,bottom:48},pos:m,loading:!0,translation:"",ipa:"",senses:[],selectedPos:"",editableMeaning:"",error:"",saved:!1});try{let d=await chrome.runtime.sendMessage({type:"TRANSLATE_REQUEST",text:u,contextSentence:p});if(!d?.ok){let E=d?.errorCode,F=E==="BUILTIN_UNAVAILABLE"?C("translateUnavailable","Chrome on-device Translator is unavailable."):E==="TOO_LONG"?C("translateTooLong","Selection exceeds 1,000 characters."):C("translateError","Could not translate this selection.");o(M=>M?{...M,loading:!1,error:F}:null);return}let x=!1;if(B(u))try{x=!!(await chrome.runtime.sendMessage({type:"VOCAB_CHECK",word:u}))?.saved}catch{x=!1}let v=Array.isArray(d.result?.senses)?d.result.senses:[],A=d.result?.translatedText||"";o(E=>E?{...E,loading:!1,translation:A,ipa:d.result?.ipa||"",senses:v,selectedPos:v[0]?v[0][0]:"",editableMeaning:A,contextTranslation:d.result?.contextTranslation||"",detectedSourceLang:d.result?.detectedSourceLang||"en",saved:x}:null)}catch{o(d=>d?{...d,loading:!1,error:C("translateError","Could not translate this selection.")}:null)}},[l]);fe(()=>{let r=f=>{if(f?.type==="OPEN_TRANSLATE_POPOVER"){let p=he();s({text:f.text||p?.text||"",rect:p?.rect||{left:24,top:24,bottom:48},contextSentence:p?.contextSentence||""})}else if(f?.type==="TRANSLATE_ACTIVE_SELECTION"){let p=he();p&&s(p)}};return chrome.runtime?.onMessage?.addListener(r),()=>{chrome.runtime?.onMessage?.removeListener(r)}},[s]),fe(()=>{let r=u=>{u.key==="Escape"&&h()},f=u=>{let m=document.getElementById(ne);if(!m)return;(u.composedPath?.()||[]).includes(m)||h()},p=async u=>{let m=document.getElementById(ne),d=u.composedPath?.()||[];if(m&&d.includes(m)||pe(u.target))return;let x=he();if(x){if(u.altKey){s(x);return}try{let{settings:v}=await chrome.storage.local.get("settings");if(v?.translate?.enabled===!1||v?.translate?.triggerMode!=="selection-icon")return;let A=te(x.rect,{width:92,height:34},{width:window.innerWidth,height:window.innerHeight});e({...x,pos:A})}catch{}}};return window.addEventListener("keydown",r),window.addEventListener("pointerdown",f),window.addEventListener("mouseup",p),()=>{l(),window.removeEventListener("keydown",r),window.removeEventListener("pointerdown",f),window.removeEventListener("mouseup",p)}},[l,h,s]);async function y(){if(n?.translation)try{await navigator.clipboard.writeText(n.translation),a(!0)}catch{a(!1)}}async function g(){if(!(!n?.translation||n.saved))try{(await chrome.runtime.sendMessage({type:"VOCAB_SAVE",entry:{word:n.text,translation:(n.editableMeaning||n.translation).trim(),ipa:n.ipa||"",pos:n.selectedPos||"",contextSentence:n.contextSentence||"",sourceTitle:document.title||"",sourceUrl:window.location.href||"",sourceLang:n.detectedSourceLang||"en"}}))?.ok&&o(f=>f?{...f,saved:!0}:null)}catch{}}return w(R,{children:[t&&!n&&w("button",{type:"button",class:"fm-trigger",style:{left:`${t.pos.x}px`,top:`${t.pos.y}px`},onMouseEnter:()=>{l(),c.current=setTimeout(()=>{c.current=null;try{chrome.runtime.sendMessage({type:"TRANSLATE_PREWARM",text:t.text,contextSentence:t.contextSentence})?.catch?.(()=>{})}catch{}},120)},onMouseLeave:l,onClick:()=>{s(t)},children:C("translateTitle","Translate")}),n&&w("section",{ref:_,class:"fm-popover",role:"dialog","aria-label":C("translateTitle","FreshMind Translate"),style:{left:`${n.pos.x}px`,top:`${n.pos.y}px`},children:[w("div",{class:"fm-header",children:[w("h2",{class:"fm-title",children:C("translateTitle","FreshMind Translate")}),w("button",{type:"button",class:"fm-close","aria-label":C("translateClose","Close translation"),onClick:h,children:"\xD7"})]}),w("div",{class:"fm-source-row",children:[w("p",{class:"fm-source",children:n.text}),n.ipa&&w("span",{class:"fm-ipa",children:n.ipa})]}),n.loading&&w("p",{class:"fm-status",children:C("translateLoading","Translating...")}),n.error&&w("p",{class:"fm-error",role:"alert",children:n.error}),n.translation&&w("p",{class:"fm-translation",children:n.translation}),n.senses?.length>0&&w("div",{class:"fm-senses",role:"group","aria-label":C("translateDictBadge","Dictionary"),children:n.senses.map(([r,f],p)=>{let u=n.selectedPos===r&&n.editableMeaning===f;return w("button",{type:"button",class:`fm-sense-btn${u?" is-active":""}`,"aria-pressed":u,onClick:()=>o(m=>m?{...m,editableMeaning:f,selectedPos:r}:null),children:["(",r,") ",f]},`${r}-${p}`)})}),n.translation&&B(n.text)&&w("input",{type:"text",class:"fm-edit-meaning","aria-label":C("translateEditMeaning","Meaning to save"),value:n.editableMeaning,onInput:r=>{let f=r.currentTarget.value;o(p=>p?{...p,editableMeaning:f}:null)}}),n.contextSentence&&w("div",{class:"fm-context-box",children:[w("p",{class:"fm-context",children:["\u201C",n.contextSentence,"\u201D"]}),n.contextTranslation&&w("p",{class:"fm-context-translation",children:[w("span",{class:"fm-context-label",children:[C("translateContextLabel","In context"),":"]})," ",n.contextTranslation]})]}),w("div",{class:"fm-actions",children:[w("button",{type:"button",class:"fm-btn",onClick:()=>st(n.text),children:C("translateListen","Listen")}),n.translation&&w("button",{type:"button",class:"fm-btn",onClick:y,children:i?C("translateCopied","Copied"):C("translateCopy","Copy")}),n.translation&&B(n.text)&&w("button",{type:"button",class:`fm-btn ${n.saved?"fm-btn-saved":"fm-btn-primary"}`,disabled:n.saved,onClick:g,children:n.saved?C("translateSavedWord","Saved \u2713"):C("translateSaveWord","Save word")})]})]})]})}function ct(){if(window.__freshmindTranslateMounted)return;window.__freshmindTranslateMounted=!0;let t=document.getElementById(ne);t||(t=document.createElement("div"),t.id=ne,(document.body||document.documentElement).appendChild(t));let e=t.shadowRoot||t.attachShadow({mode:"open"}),n=document.createElement("style");n.textContent=Ve;let o=document.createElement("div");e.replaceChildren(n,o),Ae(w(_t,{}),o)}ct();})();
