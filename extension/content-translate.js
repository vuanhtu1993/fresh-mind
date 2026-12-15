(()=>{var v,ve,$e,P,Y,$,ye,I,be,ee,Z,ze,R=Symbol.for("pv"),z={},V=[],Ve=/^m(i|n|o|s|text|space)$/,xe=Array.isArray,we=V.slice,H=Object.assign;function U(t){t&&t.parentNode&&t.remove()}function W(t,e,n,o,a){var _={type:t,props:e,key:n,ref:o,__k:null,__:null,__b:0,__e:null,__c:null,constructor:R,__v:a||++ve,__i:-1,__u:0};return!a&&v.vnode&&v.vnode(_),_}function A(t){return t.children}function j(t,e){this.props=t,this.context=e,this.__g=0}function D(t,e){if(e!=null){for(var n;e<t.__k.length;e++)if((n=t.__k[e])&&n.__e)return n.__e;if(typeof t.type!="function"||t.props.__P)return null}return t.__&&D(t.__,t.__i+1)}function me(t){(8&t.__g||(t.__g|=8,P.push(t),$++))&&Y==v.debounceRendering||((Y=v.debounceRendering)||queueMicrotask)(ke)}function ke(){try{for(var t,e,n,o,a,_,c,i=1;P.length;)if(v.__k&&v.__k(),P.length>i&&P.sort(ye),t=P.shift(),i=P.length,t&&8&t.__g&&(a=t.__P)&&(o=(e=t.__v).__e,_=[],c=[],(n=H({constructor:R},e)).__v=e.__v+1,v.vnode&&v.vnode(n),te(a,n,e,t.__n,a.namespaceURI,32&e.__u?[o]:null,_,o||D(e),32&e.__u,c),n.__v=e.__v,n.__.__k[n.__i]=n,Ee(_,n,c),e.__=e.__e=null,n.__e!=o))for(;(n=n.__)&&n.__c&&!n.props.__P;)n.__e=null,n.__k.some(function(l){return l&&(n.__e=l.__e)})}finally{($=P.length)&&(Y||queueMicrotask)(ke)}}function Ce(t,e,n,o,a,_,c,i,l,p,s){var d,u,r,f,y,h,g,m=o.__k||V;for(xe(e)||(e=[e]),l=qe(n,e,m,l,h=e.length),d=0;d<h;d++)(r=n.__k[d])!=null&&(u=~r.__i&&m[r.__i]||z,r.__i=d,g=te(t,r,u,a,_,c,i,l,p,s),f=r.__e,(u.ref!=r.ref||8&u.__u)&&(u.ref&&ne(u.ref,null,r,u),r.ref&&s.push(r.ref,r.__c||f,r)),y=y||f,!(4&r.__u)||r.__v&&l&&l==u.__e&&typeof r.type=="function"?typeof r.type=="function"&&g!==void 0?l=g:f&&(l=f.nextSibling):l=Se(r,l,t,!u.__v),u.__&&(u.__=u.__e=null),r.__u&=-21);return n.__e=y,l}function qe(t,e,n,o,a){var _,c,i,l,p,s,d,u,r,f=n.length,y=f,h=0,g=0,m=t.__k=Array(a);for(_=0;_<a;_++)(c=e[_])!=null&&typeof c!="boolean"&&typeof c!="function"?(typeof c!="object"||c.constructor===String?c=m[_]=W(null,c):xe(c)?c=m[_]=W(A,{children:c}):c.constructor===R&&c.__b?c=m[_]=W(c.type,c.props,c.key,c.ref,c.__v):m[_]=c,l=_+h,c.__=t,c.__b=t.__b+1,i=null,~(p=c.__i=Ke(c,n,l,y))&&(y--,(i=n[p])&&(i.__u|=2)),i&&i.__v?(c.__u|=16,p==l-1?h--:p==l+1?h++:p!=l&&(p>l?h--:h++,g=1)):(~p||(a>f?h--:a<f&&h++),typeof c.type!="function"&&(c.__u|=4))):m[_]=null;if(g){for(s=[],d=[],_=0;_<a;_++)if((c=m[_])&&16&c.__u){for(h=0,u=s.length;h<u;)s[r=h+u>>1]<c.__i?h=r+1:u=r;s[h]=c.__i,d[_]=h+1}for(h=s.length;_--;)d[_]&&(d[_]==h?h--:m[_].__u|=4)}if(y)for(_=0;_<f;_++)!(i=n[_])||2&i.__u||(i.__e==o&&(o=D(i)),oe(i,i));return o}function Se(t,e,n,o){var a,_,c,i,l;if(typeof t.type=="function"){if(t.props.__P)return e;if(a=t.__k)for(_=0;_<a.length;_++)(c=a[_])&&(c.__=t,e=Se(c,e,n,!1));return e}for(e&&!e.parentNode&&(e=D(t))&&!e.parentNode&&(e=null),i=t.__e,l=e;l&&l.nodeType==8;)l=l.nextSibling;for(i!=l&&(!o&&n.moveBefore&&i.parentNode?n.moveBefore(i,e):n.insertBefore(i,e||null)),e=i;(e=e&&e.nextSibling)&&e.nodeType==8&&!e.data.startsWith("$s"););return e}function Ke(t,e,n,o){var a,_=t.key,c=t.type,i=e[n],l=i&&!(2&i.__u);if(i===null&&_==null||l&&_==i.key&&c==i.type)return n;if(o>(l?1:0)){for(a=n-1;a>=0;a--)if((i=e[a])&&!(2&i.__u)&&_==i.key&&c==i.type)return a;for(a=n+1;a<e.length;a++)if((i=e[a])&&!(2&i.__u)&&_==i.key&&c==i.type)return a}return-1}function ge(t,e,n){n==null&&(n=""),e[0]=="-"?t.setProperty(e,n):t[e]=n}function F(t,e,n,o,a){var _,c;if(e=="style")if(typeof n=="string")t.style.cssText=n;else{if(typeof o=="string"&&(t.style.cssText=o=""),o)for(e in o)n&&e in n||ge(t.style,e);if(n)for(e in n)o&&n[e]===o[e]||ge(t.style,e,n[e])}else if(e[0]=="o"&&e[1]=="n")typeof n!="function"&&(n=null),(t.__e||(t.__e={}))[e]=n,n&&typeof o=="function"||(c=Z[e]||(Z[e]=Xe(e)),(t.__a||(t.__a={}))[e]=ee,_=e!=(e=e.replace(be,"$1")),(e=e.slice(2))[0]<"a"&&(e=e.toLowerCase()),n?t.addEventListener(e,c,_):t.removeEventListener(e,c,_));else{if(a=="http://www.w3.org/2000/svg")e=e.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(e!="width"&&e!="height"&&e!="href"&&e!="list"&&e!="form"&&e!="tabIndex"&&e!="download"&&e!="rowSpan"&&e!="colSpan"&&e!="role"&&e!="popover"&&e in t)try{return void(t[e]=n??"")}catch{}if(typeof n=="function")return;n==null||n===!1&&e[4]!="-"?t.removeAttribute(e):t.setAttribute(e,e=="popover"&&n==1?"":n)}}function Xe(t){return function(e){var n=this.__e;if(n){if(n=n[t],e[I]==null)e[I]=ee++;else if(e[I]<this.__a[t])return;return n(v.event?v.event(e):e)}}}function te(t,e,n,o,a,_,c,i,l,p){var s,d,u,r,f,y,h,g,m,x,b,J,fe,pe,L,de,M,N,E=e.type;if(e.constructor!==R)return null;128&n.__u&&(l=32&n.__u,s=n.__c.__z)&&(e.__u|=l,d=_=[],s.nodeType==8?i=B(s,_):_.push(s),i=_[0]||i),(s=v.__b)&&s(e);e:if(typeof E=="function"){u=c.length;try{if(g=e.props,m=(s=E.prototype)&&s.render,x=(s=E.contextType)&&o[s.__c],b=s?x?x.props.value:s.__:o,(r=n.__c)?(e.__c=r,2&r.__g&&(r.__g|=1)):(m?e.__c=r=new E(g,b):(e.__c=r=new j(g,b),r.constructor=E,r.render=Qe),x&&x.sub(r),r.state||(r.state={}),r.__n=o,r.__g|=8,r.__h=[],r.__k=[]),m&&(r.__s||(r.__s=r.state),E.getDerivedStateFromProps&&(r.__s==r.state&&(r.__s=H({},r.__s)),H(r.__s,E.getDerivedStateFromProps(g,r.__s)))),f=r.props,y=r.state,r.__v=e,n.__c){if(g!==f&&m&&!E.getDerivedStateFromProps&&r.componentWillReceiveProps&&r.componentWillReceiveProps(g,b),e.__v==n.__v&&!(8&r.__g)||!(4&r.__g)&&r.shouldComponentUpdate&&r.shouldComponentUpdate(g,r.__s,b)===!1){e.__v!=n.__v&&(r.props=g,r.state=r.__s,r.__g&=-9),e.__e=n.__e,e.__k=n.__k,e.__k.some(function(S){S&&(S.__=e)}),V.push.apply(r.__h,r.__k),r.__k=[],r.__h.length&&c.push(r),i=D(n);break e}r.componentWillUpdate&&r.componentWillUpdate(g,r.__s,b),m&&r.componentDidUpdate&&r.__h.push(function(){r.componentDidUpdate(f,y,h)})}else m&&!E.getDerivedStateFromProps&&r.componentWillMount&&r.componentWillMount(),m&&r.componentDidMount&&r.__h.push(r.componentDidMount);r.context=b,r.props=g,r.__P=t,r.__g&=-5,J=v.__r,fe=m?1:25;do r.__g&=-9,J&&J(e),s=r.render(r.props,r.state=r.__s,r.context);while(8&r.__g&&--fe);m&&(V.push.apply(r.__h,r.__k),r.__k=[]),r.state=r.__s,r.getChildContext&&(o=H({},o,r.getChildContext())),m&&n.__c&&r.getSnapshotBeforeUpdate&&(h=r.getSnapshotBeforeUpdate(f,y)),pe=s&&s.type===A&&s.key==null?s.props.children:s,g.__P&&(s=i,a=(t=g.__P).namespaceURI,l=_=null,n.props&&n.props.__P!=t&&(n.__k.some(function(S){S&&oe(S,S)}),n.__k=null),i=n.__k&&D(n,0)),i=Ce(t,pe,e,n,o,a,_,c,i,l,p),g.__P&&(e.__e=null,i=s),e.__u&=-161,d&&d.some(U),r.__h.length&&c.push(r),1&r.__g&&(r.__g&=-4)}catch(S){if(c.length=u,e.__v=null,l||_)if(S&&S.then){if(e.__u|=128|l,_){for(~(M=_.indexOf(i||void 0))||(M=_.length);(N=_[M-1])&&N.nodeType==8;)M--;for(;M<_.length;M++)if(N=_[M])if(_[M]=null,L){if(N==de)break}else{if(N.nodeType!=8)break;N.data.startsWith("$s")&&(de=B(L=N))}}if(!L){for(;i&&i.nodeType==8&&i.nextSibling;)i=i.nextSibling;L=i}(s=B(L=e.__c.__z||(e.__c.__z=L)))?(e.__e=L,i=s):e.__e=i,i=i&&i.nextSibling}else _&&_.some(U);else e.__e=n.__e;e.__k||(e.__k=n.__k||[]),e.__k.some(function(he){he&&(he.__=e)}),S&&S.then||Te(e),(s=n.__c)&&s.__v!=e&&((e.__c=s).__v=e),v.__e(S,e,n)}}else i=e.__e=Ge(n.__e,e,n,o,a,_,c,l,p,t);return(s=v.diffed)&&s(e),i}function B(t,e){if(t&&t.nodeType==8&&t.data.startsWith("$s"))for(var n=1;t=t.nextSibling;){if(t.nodeType==8){if(t.data.startsWith("$s"))n++;else if(t.data.startsWith("/$s")&&!--n)return t}e&&e.push(t)}}function Te(t){t&&(t.__c&&(t.__c.__g|=4),t.__k&&t.__k.some(Te))}function Ee(t,e,n){for(var o=0;o<n.length;)ne(n[o++],n[o++],n[o++]);v.__c&&v.__c(e,t),t.some(function(a){try{t=a.__h,a.__h=[],t.some(function(_){_.call(a)})}catch(_){v.__e(_,a.__v)}})}function Ge(t,e,n,o,a,_,c,i,l,p){var s,d,u,r,f,y,h,g,m=n.props||z,x=e.props,b=e.type;if(b=="svg"?a="http://www.w3.org/2000/svg":b=="math"?a="http://www.w3.org/1998/Math/MathML":a||(a="http://www.w3.org/1999/xhtml"),_){for(s=0;s<_.length;s++)if((f=_[s])&&(b?f.localName==b:f.nodeType==3)){t=f,_[s]=null;break}}if(!t){if(g=p.ownerDocument||document,!b)return g.createTextNode(x);t=g.createElementNS(a,b,x.is?x:p),i&&(v.__m&&v.__m(e,_),i=!1),_=null}if(b){if(p=b=="template"&&t.content||t,_=b=="textarea"&&x.defaultValue!=null?null:_&&we.call(p.childNodes),!i&&_)for(m={},s=0;s<t.attributes.length;s++)m[(f=t.attributes[s]).name]=f.value;for(s in m)f=m[s],s=="dangerouslySetInnerHTML"?u=f:s=="children"||s in x||s=="value"&&"defaultValue"in x||s=="checked"&&"defaultChecked"in x||F(t,s,null,f,a);for(s in x)f=x[s],s=="children"?r=f:s=="dangerouslySetInnerHTML"?d=f:s=="value"?y=f:s=="checked"?h=f:i&&typeof f!="function"||m[s]===f||F(t,s,f,m[s],a);d?(i||u&&(d.__html==u.__html||d.__html==t.innerHTML)||(t.innerHTML=d.__html),e.__k=[]):(u&&(t.textContent=""),(b=="foreignObject"||a=="http://www.w3.org/1998/Math/MathML"&&Ve.test(b))&&(a="http://www.w3.org/1999/xhtml"),Ce(p,r,e,n,o,a,_,c,_?_[0]:n.__k&&D(n,0),i,l),_&&_.some(U)),i&&b!="textarea"||(s="value",b=="progress"&&y==null?t.removeAttribute(s):y==null||y===t[s]&&(b!="progress"||y)||F(t,s,y,m[s],a),s="checked",h!=null&&h!=t[s]&&F(t,s,h,m[s],a))}else m===x||i&&t.data==x||(t.data=x);return t}function ne(t,e,n,o){try{typeof t=="function"?e?e.__x=t(e)||1:o&&(o=o.__c||o.__e)&&(e=o.__x)&&(o.__x=null,typeof e=="function"?e():t(null)):t.current=e}catch(a){v.__e(a,n)}}function oe(t,e,n){var o,a,_,c;if(v.unmount&&v.unmount(t),!(o=t.ref)||o.current&&o.current!=t.__e||ne(o,null,e,t),o=t.__c){if(o.componentWillUnmount)try{o.componentWillUnmount()}catch(i){v.__e(i,e)}o.__P=o.__n=null}if(o=t.__k)for(c=0;c<o.length;c++)o[c]&&oe(o[c],e,typeof t.type!="function"||n&&!t.props.__P);n||((o=t.__c)&&(o=o.__z)&&(a=B(o,_=[]))&&(o==t.__e&&_.some(U),U(a),U(o)),U(t.__e)),t.__e=t.__c=t.__=null}function Qe(t,e,n){return this.constructor(t,n)}function Me(t,e){var n,o,a,_;v.__&&v.__(t,e),e.nodeType==9&&(e=e.documentElement),o=(n=t&&32&t.__u)?null:e.__k,e.__k=W(A,{children:[t]}),a=[],_=[],te(e,e.__k,o||z,z,e.namespaceURI,o?null:e.firstChild?we.call(e.childNodes):null,a,o?o.__e:e.firstChild,n,_),Ee(a,e.__k,_),e.__k.props.children=null}v={__e:function(t,e,n,o){for(var a,_,c;e=e.__;)if((a=e.__c)&&(e=a.__v)&&!(1&a.__g)){a.__g|=4;try{if((c=(_=a.constructor)&&_.getDerivedStateFromError)&&a.setState(_.getDerivedStateFromError(t)),a.componentDidCatch&&(a.componentDidCatch(t,o||{}),c=1),c&&8&a.__g)return void(a.__g|=2)}catch(i){t=i}}throw $=0,t}},ve=0,$e=function(t){return t!=null&&t.constructor===R},j.prototype.setState=function(t,e){var n=this.__s;n&&n!=this.state||(n=this.__s=H({},this.state)),typeof t=="function"&&(t=t(H({},n),this.props)),t&&(H(n,t),this.__v&&(e&&this.__k.push(e),me(this)))},j.prototype.forceUpdate=function(t){this.__v&&(this.__g|=4,t&&this.__h.push(t),me(this))},j.prototype.render=A,P=[],$=0,ye=function(t,e){return t.__v.__b-e.__v.__b},I=Symbol(),be=/(PointerCapture)$|Capture$/i,ee=0,Z={},ze=0;var Re,T,Pe,re=Object.is,q=0,Oe=[],K=[],k=v,Ae=k.__r,Le=k.diffed,Ne=k.__c,Ue=k.unmount;function ae(t){var e=Re++;k.__h&&k.__h(T,e,q||t),q=0;var n=T.__H||(T.__H={__:[],__h:[]});return n.__[e]||(n.__[e]={})}function X(t){return q=1,Je(We,t)}function Je(t,e,n){var o,a=ae(2);return a.t=t,a.__c||(a.__=[n?n(e):We(void 0,e),function(_){var c=(a.__N||a.__)[0],i=a.t(c,_);re(c,i)||(a.__N=[i,a.__[1]],a.__c.setState({}))}],a.__c=T,T.__f||(T.__f=!0,T.shouldComponentUpdate=(o=T.shouldComponentUpdate,function(_,c,i){var l=this.__H;if(!l)return!0;var p=!1,s=this.props!=_;if(l.__.some(function(u){u.__N&&(p=!0,re(u.__[0],u.__N[0])||(s=!0))}),o){var d=o.call(this,_,c,i);return p?d||s:d}return!p||s}))),a.__}function ie(t,e){var n=ae(3);!k.__s&&Ie(n.__H,e)&&(n.__P=!0,n.__=t,n.u=e,T.__H.__h.push(n))}function Ye(t,e){var n=ae(7);return Ie(n.__H,e)&&(n.__=t(),n.__H=e),n.__}function se(t,e){return q=8,Ye(function(){return t},e)}function Fe(t){for(var e,n=[],o=function(){try{O(e)}catch(a){t?k.__e(a,{__:(e=e.__P)&&e.__v}):(e.__c=function(){throw a},n.push(e))}};e=K.shift();)o();K=n}function Ze(){var t;do for(Fe(1);t=Oe.shift();){var e=t.__H;if(t.__P&&e)try{e.__h.some(O),e.__h.some(_e),e.__h=[]}catch(n){e.__h=[],k.__e(n,t.__v)}}while(K.length)}k.__k=Fe,k.__r=function(t){Ae&&Ae(t);var e=t.__c,n=e.__H;n&&(T==e?e.__h=[]:(n.__h.some(O),n.__h.some(_e)),n.__h=[],n.__.some(function(o){o.__N&&(o.__=o.__N),o.u=o.__N=void 0})),T=e,Re=0},k.diffed=function(t){Le&&Le(t);var e=t.__c;e&&e.__H&&(e.__H.__h.length&&De(Oe.push(e)),e.__H.__.some(function(n){n.u&&(n.__H=n.u)})),T=null},k.__c=function(t,e){e.some(function(n){try{n.__h.some(O),n.__h=n.__h.filter(function(o){return!o.__||_e(o)})}catch(o){n.__h=[function(){throw o}]}}),Ne&&Ne(t,e)},k.unmount=function(t){Ue&&Ue(t);var e,n,o=t.__c;o&&o.__H&&(o.__H.__.some(function(a){try{if(a.__P&&a.__c){if(n===void 0){for(n=t.__;n&&(!n.__c||!n.__c.__P);)n=n.__;n=n&&n.__c}a.__P=n,De(K.push(a))}else O(a)}catch(_){e=_}}),o.__H=void 0,e&&k.__e(e,o.__v))};var He=typeof requestAnimationFrame=="function";function et(t){var e=function(){clearTimeout(n),He&&cancelAnimationFrame(o),setTimeout(t)},n=setTimeout(e,35),o=He&&requestAnimationFrame(e)}function De(t){t!=1&&Pe==k.requestAnimationFrame||((Pe=k.requestAnimationFrame)||et)(Ze)}function O(t){var e=t.__c;typeof e=="function"&&(t.__c=void 0,e())}function _e(t){t.__c=t.__()}function Ie(t,e){return!t||t.length!=e.length||e.some(function(n,o){return!re(n,t[o])})}function We(t,e){return typeof e=="function"?e(t):e}function ce(t){if(!t)return!1;if(t.isContentEditable)return!0;let e=typeof t.tagName=="string"?t.tagName.toUpperCase():"";return e==="INPUT"||e==="TEXTAREA"||e==="SELECT"?!0:typeof t.closest=="function"?!!t.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'):!1}function le(t,e,n,o=12){let a=Math.max(n?.width??1024,o*2+1),_=Math.max(n?.height??768,o*2+1),c=Math.min(e?.width??320,a-o*2),i=Math.min(e?.height??180,_-o*2),l=Number.isFinite(t?.left)?t.left:o,p=Math.max(o,a-c-o),s=Math.min(Math.max(o,l),p),d=(Number.isFinite(t?.bottom)?t.bottom:o)+8,u=(Number.isFinite(t?.top)?t.top:o)-i-8,r=d;d+i>_-o&&u>=o&&(r=u);let f=Math.max(o,_-i-o);return r=Math.min(Math.max(o,r),f),{x:Math.round(s),y:Math.round(r)}}function je(t,e,n=320){if(typeof t!="string"||typeof e!="string")return"";let o=e.trim(),a=t.replace(/\s+/g," ").trim();if(!o||!a)return"";let _=a.toLowerCase().indexOf(o.toLowerCase());if(_===-1)return"";let c=0;for(let p=_-1;p>=0;p--)if(/[.!?]/.test(a[p])&&(p+1>=a.length||/\s/.test(a[p+1]))){c=p+1;break}let i=a.length;for(let p=_+o.length;p<a.length;p++)if(/[.!?]/.test(a[p])){i=p+1;break}let l=a.slice(c,i).trim();return l.length<=n?l:`${l.slice(0,n-1).trimEnd()}\u2026`}function G(t){if(typeof t!="string")return!1;let e=t.trim().replace(/\s+/g," ");return!e||e.length>120?!1:e.split(" ").length<=6}var Be=`:host {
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
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.fm-source {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #122a2a;
  word-break: break-word;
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

.fm-context {
  margin: 0;
  font-size: 12px;
  color: #345454;
  font-style: italic;
  word-break: break-word;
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

  .fm-translation {
    background: #173a3e;
    color: #8cebe1;
    border-left-color: #2ec4b6;
  }

  .fm-context,
  .fm-status {
    color: #b7dedb;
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

`;var nt=Symbol.for("pv"),ot=0;function w(t,e,n,o,a,_){e||(e={});var c,i,l=e;if("ref"in l&&typeof t!="function")for(i in l={},e)i=="ref"?c=e[i]:l[i]=e[i];var p={type:t,props:l,key:n,ref:c,__k:null,__:null,__b:0,__e:null,__c:null,constructor:nt,__v:--ot,__i:-1,__u:0};return(a||_)&&(p.__source=a,p.__self=_),v.vnode&&v.vnode(p),p}var Q="freshmind-translate-root",rt=1e3;function C(t,e){try{return chrome.i18n?.getMessage?.(t)||e}catch{return e}}function _t(t){if(!(!t||typeof window.speechSynthesis>"u"))try{window.speechSynthesis.cancel();let e=new SpeechSynthesisUtterance(t);e.lang="en-US",e.rate=.95,window.speechSynthesis.speak(e)}catch{}}function ue(){let t=window.getSelection?.();if(!t||t.rangeCount===0||t.isCollapsed)return null;let e=t.toString().trim();if(!e)return null;let n=t.anchorNode?.nodeType===1?t.anchorNode:t.anchorNode?.parentElement;if(ce(n))return null;let a=t.getRangeAt(0).getBoundingClientRect(),_={left:a.left||24,top:a.top||24,bottom:a.bottom||48},i=(n?.closest?.("p, li, blockquote, div, article, section, h1, h2, h3, h4, td")||n)?.textContent||"",l=G(e)?je(i,e):"";return{text:e,rect:_,contextSentence:l}}function at(){let[t,e]=X(null),[n,o]=X(null),[a,_]=X(!1),c=se(()=>{e(null),o(null),_(!1)},[]),i=se(async({text:s,rect:d,contextSentence:u=""})=>{let r=typeof s=="string"?s.trim():"";if(!r)return;e(null),_(!1);let f=le(d||{left:24,top:24,bottom:48},{width:340,height:210},{width:window.innerWidth,height:window.innerHeight});if([...r].length>rt){o({text:r,contextSentence:u,pos:f,loading:!1,translation:"",error:C("translateTooLong","Selection exceeds 1,000 characters."),saved:!1});return}o({text:r,contextSentence:u,pos:f,loading:!0,translation:"",error:"",saved:!1});try{let y=await chrome.runtime.sendMessage({type:"TRANSLATE_REQUEST",text:r});if(!y?.ok){let g=y?.errorCode,m=g==="BUILTIN_UNAVAILABLE"?C("translateUnavailable","Chrome on-device Translator is unavailable."):g==="TOO_LONG"?C("translateTooLong","Selection exceeds 1,000 characters."):C("translateError","Could not translate this selection.");o(x=>x?{...x,loading:!1,error:m}:null);return}let h=!1;if(G(r))try{h=!!(await chrome.runtime.sendMessage({type:"VOCAB_CHECK",word:r}))?.saved}catch{h=!1}o(g=>g?{...g,loading:!1,translation:y.result?.translatedText||"",detectedSourceLang:y.result?.detectedSourceLang||"en",saved:h}:null)}catch{o(y=>y?{...y,loading:!1,error:C("translateError","Could not translate this selection.")}:null)}},[]);ie(()=>{let s=d=>{if(d?.type==="OPEN_TRANSLATE_POPOVER"){let u=ue();i({text:d.text||u?.text||"",rect:u?.rect||{left:24,top:24,bottom:48},contextSentence:u?.contextSentence||""})}else if(d?.type==="TRANSLATE_ACTIVE_SELECTION"){let u=ue();u&&i(u)}};return chrome.runtime?.onMessage?.addListener(s),()=>{chrome.runtime?.onMessage?.removeListener(s)}},[i]),ie(()=>{let s=r=>{r.key==="Escape"&&c()},d=r=>{let f=document.getElementById(Q);if(!f)return;(r.composedPath?.()||[]).includes(f)||c()},u=async r=>{let f=document.getElementById(Q),y=r.composedPath?.()||[];if(f&&y.includes(f)||ce(r.target))return;let h=ue();if(h){if(r.altKey){i(h);return}try{let{settings:g}=await chrome.storage.local.get("settings");if(g?.translate?.enabled===!1||g?.translate?.triggerMode!=="selection-icon")return;let m=le(h.rect,{width:92,height:34},{width:window.innerWidth,height:window.innerHeight});e({...h,pos:m})}catch{}}};return window.addEventListener("keydown",s),window.addEventListener("pointerdown",d),window.addEventListener("mouseup",u),()=>{window.removeEventListener("keydown",s),window.removeEventListener("pointerdown",d),window.removeEventListener("mouseup",u)}},[c,i]);async function l(){if(n?.translation)try{await navigator.clipboard.writeText(n.translation),_(!0)}catch{_(!1)}}async function p(){if(!(!n?.translation||n.saved))try{(await chrome.runtime.sendMessage({type:"VOCAB_SAVE",entry:{word:n.text,translation:n.translation,contextSentence:n.contextSentence||"",sourceTitle:document.title||"",sourceUrl:window.location.href||"",sourceLang:n.detectedSourceLang||"en"}}))?.ok&&o(d=>d?{...d,saved:!0}:null)}catch{}}return w(A,{children:[t&&!n&&w("button",{type:"button",class:"fm-trigger",style:{left:`${t.pos.x}px`,top:`${t.pos.y}px`},onClick:()=>{i(t)},children:C("translateTitle","Translate")}),n&&w("section",{class:"fm-popover",role:"dialog","aria-label":C("translateTitle","FreshMind Translate"),style:{left:`${n.pos.x}px`,top:`${n.pos.y}px`},children:[w("div",{class:"fm-header",children:[w("h2",{class:"fm-title",children:C("translateTitle","FreshMind Translate")}),w("button",{type:"button",class:"fm-close","aria-label":C("translateClose","Close translation"),onClick:c,children:"\xD7"})]}),w("div",{class:"fm-source-row",children:w("p",{class:"fm-source",children:n.text})}),n.loading&&w("p",{class:"fm-status",children:C("translateLoading","Translating...")}),n.error&&w("p",{class:"fm-error",role:"alert",children:n.error}),n.translation&&w("p",{class:"fm-translation",children:n.translation}),n.contextSentence&&w("p",{class:"fm-context",children:["\u201C",n.contextSentence,"\u201D"]}),w("div",{class:"fm-actions",children:[w("button",{type:"button",class:"fm-btn",onClick:()=>_t(n.text),children:C("translateListen","Listen")}),n.translation&&w("button",{type:"button",class:"fm-btn",onClick:l,children:a?C("translateCopied","Copied"):C("translateCopy","Copy")}),n.translation&&G(n.text)&&w("button",{type:"button",class:`fm-btn ${n.saved?"fm-btn-saved":"fm-btn-primary"}`,disabled:n.saved,onClick:p,children:n.saved?C("translateSavedWord","Saved \u2713"):C("translateSaveWord","Save word")})]})]})]})}function it(){if(window.__freshmindTranslateMounted)return;window.__freshmindTranslateMounted=!0;let t=document.getElementById(Q);t||(t=document.createElement("div"),t.id=Q,(document.body||document.documentElement).appendChild(t));let e=t.shadowRoot||t.attachShadow({mode:"open"}),n=document.createElement("style");n.textContent=Be;let o=document.createElement("div");e.replaceChildren(n,o),Me(w(at,{}),o)}it();})();
