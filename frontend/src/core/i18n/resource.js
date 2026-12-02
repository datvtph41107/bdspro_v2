// Canonical nested JSON is compiled once per loaded locale.
// The indexes reference the same frozen branches/strings, not cloned dictionaries.
function validKey(name){
  if(!name||name.includes('.')||['__proto__','constructor','prototype'].includes(name))throw new Error('invalid_resource_key');
}
function isBranch(value){return value!==null&&typeof value==='object'&&!Array.isArray(value)}
export function flattenResource(resource,prefix='',result=Object.create(null)){
  for(const [name,value] of Object.entries(resource)){
    validKey(name);
    const key=prefix?prefix+'.'+name:name;
    if(typeof value==='string')result[key]=value;
    else if(isBranch(value))flattenResource(value,key,result);
    else throw new Error('invalid_resource_value');
  }
  return result;
}
export function compileResource(base,overlay){
  const messages=Object.create(null),groups=Object.create(null);
  function visit(source,translation,prefix){
    const branch=Object.create(null);
    for(const [name,fallback] of Object.entries(source)){
      validKey(name);
      const key=prefix?prefix+'.'+name:name;
      const value=isBranch(translation)&&Object.hasOwn(translation,name)?translation[name]:undefined;
      if(typeof fallback==='string')messages[key]=branch[name]=typeof value==='string'?value:fallback;
      else if(isBranch(fallback))branch[name]=visit(fallback,value,key);
      else throw new Error('invalid_resource_value');
    }
    if(prefix)groups[prefix]=branch;
    return Object.freeze(branch);
  }
  const resources=visit(base,overlay,'');
  return {resources,messages:Object.freeze(messages),groups:Object.freeze(groups)};
}
