"use strict";
// Each row pairs a project with different data, checks and messages.
// Both the listing and mini-console use the same immutable input sample.
const scenarios=[
 ["\u5c0f\u5c4b","coffee|\u5496\u5561\u8c46|\u676f","cats|\u732b\u54aa|\u53ea","cookies|\u997c\u5e72|\u5757"],
 ["\u4e66\u67b6","books|\u91c7\u96c6\u4e66\u76ee|\u672c","titles|\u53bb\u91cd\u6807\u9898|\u6761","links|\u6709\u6548\u94fe\u63a5|\u4e2a"],
 ["\u9762\u5305\u5e97","orders|\u5348\u591c\u8ba2\u5355|\u5355","receipts|\u8865\u6253\u5c0f\u7968|\u5f20","refunds|\u9000\u6b3e|\u7b14"],
 ["\u6d4b\u8bd5\u53f0","cases|\u56de\u5f52\u6d4b\u8bd5|\u9879","errors|\u5931\u8d25\u91cd\u8bd5|\u9879","checks|\u65ad\u8a00|\u6761"],
 ["\u4ed3\u5e93","stock|\u5728\u5e93\u5546\u54c1|\u4ef6","returns|\u9000\u8d27|\u4ef6","shelves|\u8d27\u67b6|\u7ec4"],
 ["\u8d26\u623f","ledger|\u8d26\u6b3e|\u5143","bills|\u65e7\u53d1\u7968|\u5f20","credits|\u5165\u8d26|\u5143"],
 ["\u540e\u53f0","queue|\u5f85\u5904\u7406\u56fe\u7247|\u5f20","workers|\u7a7a\u95f2\u7ebf\u7a0b|\u4e2a","jobs|\u6162\u4efb\u52a1|\u4e2a"],
 ["\u6863\u6848\u9986","pages|\u7d22\u5f15\u9875|\u9875","terms|\u5173\u952e\u8bcd|\u4e2a","files|\u65e7\u62a5\u7eb8|\u4efd"],
 ["\u8de8\u5e74\u591c","guests|\u5728\u7ebf\u89c2\u4f17|\u4eba","packets|\u4e22\u5305|\u4e2a","latency|\u5ef6\u8fdf|\u6beb\u79d2"],
 ["\u4e91\u7aef","pods|\u670d\u52a1\u5b9e\u4f8b|\u4e2a","rollout|\u7070\u5ea6\u8282\u70b9|\u53f0","alerts|\u544a\u8b66|\u6761"],
 ["\u914d\u9001\u7ad9","routes|\u8def\u7ebf|\u6761","parcels|\u5305\u88f9|\u4ef6","riders|\u9a91\u624b|\u4eba"],
 ["\u8f66\u7ad9","transfer|\u6362\u4e58\u4f59\u91cf|\u5206\u949f","delay|\u665a\u70b9|\u5206\u949f","seats|\u7a7a\u5ea7|\u4e2a"],
 ["\u8bd1\u7ad9","words|\u5f85\u8bd1\u8bcd|\u4e2a","languages|\u8bed\u79cd|\u79cd","captions|\u5b57\u5e55|\u884c"],
 ["\u5730\u7403","regions|\u5730\u5f62\u5206\u533a|\u5757","rain|\u964d\u6c34|\u6beb\u7c73","sensors|\u89c2\u6d4b\u7ad9|\u5ea7"],
 ["\u6708\u9762","backups|\u5907\u4efd\u5206\u7247|\u5757","storage|\u5b58\u50a8\u7a7a\u95f4|GB","drives|\u51b7\u5907\u78c1\u76d8|\u53f0"],
 ["\u706b\u661f","water|\u996e\u7528\u6c34|\u5347","oxygen|\u6c27\u6c14\u74f6|\u4e2a","crops|\u6e29\u5ba4\u4f5c\u7269|\u682a"],
 ["\u884c\u661f\u6e2f","cargo|\u8d27\u7269|\u5428","fuel|\u71c3\u6599|\u5347","ships|\u8d27\u8239|\u8258"],
 ["\u6234\u68ee\u4e91","mirrors|\u53cd\u5c04\u955c|\u9762","energy|\u53d1\u7535\u529f\u7387|\u5146\u74e6","nodes|\u5149\u80fd\u8282\u70b9|\u4e2a"],
 ["\u94f6\u6cb3","drift|\u65f6\u949f\u6f02\u79fb|\u6beb\u79d2","pulses|\u540c\u6b65\u8109\u51b2|\u6b21","offset|\u6821\u6b63\u91cf|\u6beb\u79d2"],
 ["\u661f\u7cfb\u56e2","tasks|\u8de8\u661f\u7cfb\u4f5c\u4e1a|\u9879","cores|\u7a7a\u95f2\u6838\u5fc3|\u4e2a","hops|\u8def\u7531\u8df3\u6570|\u8df3"],
 ["\u6a21\u62df\u5b87\u5b99","epochs|\u6f14\u5316\u5468\u671f|\u8f6e","faults|\u65f6\u7a7a\u5f02\u5e38|\u5904","seeds|\u521d\u59cb\u661f\u7cfb|\u4e2a"],
 ["\u5b87\u5b99","beacons|\u540c\u6b65\u4fe1\u6807|\u5ea7","replicas|\u4ee3\u7801\u526f\u672c|\u4efd","portals|\u661f\u95e8|\u5ea7"]
];
const blockSize=8;
function programStart(i){
  return Math.max(g.programFrom,i?(g["start"+i]??g.restored):snippets.length);
}
function programLine(i,line){
  const pos=line-programStart(i);
  const block=Math.floor(pos/blockSize);
  let seed=(Math.imul(block+7,2654435761)^(i*19937))>>>0;
  const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
  const row=scenarios[i];
  const [key,item,unit]=row[1+(block%3)].split("|");
  const site=["\u6668\u66e6","\u767d\u9cb8","\u8fdc\u5e06","\u5317\u8fb0","\u6a58\u5b50","\u661f\u706b","\u98ce\u94c3","\u4e91\u96c0"][pick(8)]+row[0];
  const x=5+pick(70),y=3+pick(32),z=1+pick(10);
  const data=[x,y,z,pick(2)?x:y];
  const values=JSON.stringify(data);
  const modes=[
    ["total","sum("+key+")",x+y+z+data[3],"\u5408\u8ba1",120],
    ["peak","max("+key+")",Math.max(...data),"\u5cf0\u503c",50],
    ["spread","max("+key+") - min("+key+")",Math.max(...data)-Math.min(...data),"\u6781\u5dee",38],
    ["mean","sum("+key+") // len("+key+")",Math.floor((x+y+z+data[3])/4),"\u5747\u503c",24],
    ["median","sorted("+key+")[2]",data.slice().sort((a,b)=>a-b)[2],"\u4e0a\u4e2d\u4f4d\u6570",30],
    ["unique","len(set("+key+"))",new Set(data).size,"\u4e0d\u540c\u8bfb\u6570",3],
    ["share","sum("+key+") // "+z,Math.floor((x+y+z+data[3])/z),"\u6bcf\u7ec4",20],
    ["spare","max(0, 100 - sum("+key+"))",Math.max(0,100-x-y-z-data[3]),"\u8ddd\u76ee\u6807\u8fd8\u5dee",10]
  ];
  const [name,expr,value,label,limit]=modes[(block+pick(3)*3)%modes.length];
  const high=value>=limit;
  const highMsg=["\u542f\u52a8\u5907\u7528\u7ebf\u8def","\u5206\u6279\u5904\u7406","\u5b89\u6392\u590d\u6838","\u5207\u6362\u5230\u5907\u7528\u7ec4"][pick(4)];
  const lowMsg=["\u4fdd\u6301\u5f53\u524d\u914d\u7f6e","\u8bb0\u5f55\u5feb\u7167","\u68c0\u67e5\u4e0b\u4e00\u7ad9","\u5199\u5165\u65e5\u5fd7"][pick(4)];
  const text=site+" \u00b7 "+item+label;
  const lines=[
    ["# "+site+" / "+item],
    [key+" = "+values],
    [name+" = "+expr],
    ['print("'+text+'", '+name+', "'+(name==="unique"?"\u79cd":unit)+'")',text+" "+value+" "+(name==="unique"?"\u79cd":unit)],
    ["if "+name+" >= "+limit+":"],
    ['    print("'+highMsg+'")',high?highMsg:null],
    ["else:"],
    ['    print("'+lowMsg+'")',high?null:lowMsg]
  ];
  const variant=pick(5);
  if(variant===1){
    return [
      ["def inspect_"+key+"("+key+"):"],
      ["    return "+expr],
      [key+" = "+values],
      [name+" = inspect_"+key+"("+key+")"],
      ["# "+text],
      ['print("'+item+'", '+name+')',item+" "+value],
      ['status = "'+highMsg+'" if '+name+' >= '+limit+' else "'+lowMsg+'"'],
      ["print(status)",high?highMsg:lowMsg]
    ][pos%blockSize];
  }
  if(variant===2){
    const hits=data.filter(v=>v>=limit);
    return [
      ["# "+site+" / "+item],
      [key+" = "+values],
      ["hits = []"],
      ["for sample in "+key+":"],
      ["    if sample >= "+limit+":"],
      ["        hits.append(sample)"],
      ['print("'+item+'\u8fbe\u6807\u6570", len(hits))',item+"\u8fbe\u6807\u6570 "+hits.length],
      ['print("'+site+'", hits)',site+" ["+hits.join(", ")+"]"]
    ][pos%blockSize];
  }
  if(variant===3){
    const reserve=2*x+y;
    const used=data.reduce((a,b)=>a+b);
    return [
      ["# "+site+" / "+item+"\u9884\u7b97"],
      ["budget = "+reserve],
      [key+" = "+values],
      ["used = sum("+key+")"],
      ["gap = budget - used"],
      ['print("'+item+'\u4f59\u91cf", gap)',item+"\u4f59\u91cf "+(reserve-used)],
      ["if gap < 0:"],
      ['    print("\u7533\u8bf7\u8ffd\u52a0", -gap)',used>reserve?"\u7533\u8bf7\u8ffd\u52a0 "+(used-reserve):null]
    ][pos%blockSize];
  }
  return lines[pos%blockSize];
}
