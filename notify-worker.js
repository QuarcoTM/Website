'use strict';
// Notifications only. No caches, credentials, background data collection or push subscription.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=event.notification.data?.target||'home';
 event.waitUntil((async()=>{
  const scope=self.registration.scope;
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const tab=windows.find(c=>c.url.startsWith(scope));
  if(tab){await tab.focus();tab.postMessage({type:'sitelab-notify',target});return}
  await self.clients.openWindow(scope)
 })())
});
