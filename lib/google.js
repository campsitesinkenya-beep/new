// Google Search Console ownership and Google Tag Manager.
export const VERIFICATION = "__hW7vVOoKHkNQ0wNyVj101Q8_SY6weBt1TuNPDacJo";
export const GTM = "GTM-5JFX6NLS";
// Runs in the page head, but waits for the page to finish loading so that
// statistics never slow it down. Visitors who turned tracking off, in their account or
// in their browser, are left out, and so are private account pages.
export const tagManager = `(function(w,d,n){
w.dataLayer=w.dataLayer||[];
w.gtag=function(){w.dataLayer.push(arguments)};
try{
if(w.localStorage.getItem("camp-privacy")==="off")return;
}catch(e){}
if(n.doNotTrack==="1"||n.globalPrivacyControl)return;
if(/^\\/(account|login|register|reset|forgot-password|sign-out|track|shop\\/order)/.test(w.location.pathname))return;
w.gtag("js",new Date());
function start(){
w.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});
var s=d.createElement("script");
s.async=true;
s.src="https://www.googletagmanager.com/gtm.js?id=${GTM}";
d.head.appendChild(s);
}
function wait(){w.requestIdleCallback?w.requestIdleCallback(start,{timeout:4000}):w.setTimeout(start,1500)}
if(d.readyState==="complete")wait();
else w.addEventListener("load",wait,{once:true});
})(window,document,navigator);`;
