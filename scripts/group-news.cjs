// Group related fixes into one public update, keeping installer versions intact.
function groupNews(items,groups=[]){
  const grouped=new Set();const result=[];
  for(const item of items){
    const group=groups.find(entry=>entry.versions.includes(item.releaseVersion));
    if(group){
      // Silent follow-up builds retain the original date and delivery identity.
      if(group.anchorVersion && item.releaseVersion!==group.anchorVersion)continue;
      if(group.silent || grouped.has(group.id))continue;
      grouped.add(group.id);
      result.push({id:group.id,publishedAt:group.anchorPublishedAt||item.publishedAt,title:group.title,body:group.body,action:group.action||'notifications'});
    }else{
      const {releaseVersion,...publicItem}=item;result.push(publicItem);
    }
  }
  return result;
}
// The bell is bundled with the app. Only the public feed is consumed by
// the scheduled phone and Discord broadcasters.
function splitNews(items,groups){
  const appOnly = new Set(groups.filter(g=>g.appOnly===true).map(g=>g.id));
  const grouped = groupNews(items,groups);
  return {
    bell: grouped.slice(0,6).map(item=>appOnly.has(item.id)?{...item,appOnly:true}:item),
    broadcast: grouped.filter(item=>!appOnly.has(item.id)).slice(0,6)
  };
}
module.exports={groupNews,splitNews};
