type Kind="inquiry"|"project"|"renewal"|"ticket";
const titles:Record<Kind,string>={inquiry:"Получено запитване",project:"Обновяване на проекта",renewal:"Предстоящо подновяване",ticket:"Обновяване на заявка"};
const safe=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
export function renderEmail(kind:Kind,recipient:string,body:string,portalUrl:string){
 const url=new URL(portalUrl);
 if(url.protocol!=="https:"||url.username||url.password)throw Error("Invalid portal URL");
 const subject=titles[kind];const text=`Здравейте, ${recipient},\n\n${body}\n\nКлиентски панел: ${url.href}\n\nWebStudio`;
 const html=`<!doctype html><html lang="bg"><body style="margin:0;background:#f8f9f5;font-family:Arial,sans-serif;color:#142c31"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" style="max-width:560px;background:#fff;border:1px solid #d5ded5" cellspacing="0" cellpadding="0"><tr><td style="background:#143638;color:#ddec9d;padding:22px;font-size:26px;font-weight:bold">WebStudio</td></tr><tr><td style="padding:26px"><h1 style="font-size:23px;margin:0 0 16px">${safe(subject)}</h1><p>Здравейте, ${safe(recipient)},</p><p style="line-height:1.6">${safe(body).replace(/\n/g,"<br>")}</p><p><a style="display:inline-block;background:#185e56;color:#fff;text-decoration:none;padding:12px 18px;border-radius:4px" href="${safe(url.href)}">Клиентски панел</a></p></td></tr><tr><td style="background:#e8eee7;padding:18px;font-size:13px">WebStudio · Служебно известие</td></tr></table></td></tr></table></body></html>`;return {subject,text,html};
}
