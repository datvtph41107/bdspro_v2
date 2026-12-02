// Compile once per loaded locale. Nested source remains the canonical shape.
export function flattenResource(resource,prefix='',result=Object.create(null)){
  for(const [name,value] of Object.entries(resource)){
    if(!name||name.includes('.')||['__proto__','constructor','prototype'].includes(name))throw new Error('invalid_resource_key');
    const key=prefix?prefix+'.'+name:name;
    if(typeof value==='string')result[key]=value;
    else if(value&&typeof value==='object'&&!Array.isArray(value))flattenResource(value,key,result);
    else throw new Error('invalid_resource_value');
  }
  return result;
}
export function freezeTree(tree){
  for(const value of Object.values(tree))if(value&&typeof value==='object')freezeTree(value);
  return Object.freeze(tree);
}
export function compileResource(base,overlay,aliases){
  const messages=Object.create(null),groups=Object.create(null),tree=Object.create(null);
  for(const [key,value] of Object.entries(base))messages[key]=Object.hasOwn(overlay,key)?overlay[key]:value;
  for(const [key,ref] of Object.entries(aliases)){
    if(Object.hasOwn(messages,key)||!Object.hasOwn(messages,ref))throw new Error('invalid_resource_alias');
    messages[key]=messages[ref];
  }
  for(const [key,value] of Object.entries(messages)){
    const parts=key.split('.'),name=parts.pop(),ns=parts.join('.');
    let branch=tree;
    for(const part of parts)branch=branch[part]??=Object.create(null);
    branch[name]=value;
    groups[ns]=branch;
  }
  return {messages:Object.freeze(messages),groups:Object.freeze(groups),resources:freezeTree(tree)};
}
