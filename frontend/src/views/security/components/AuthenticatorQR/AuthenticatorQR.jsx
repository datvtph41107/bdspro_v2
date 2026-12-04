import { useResources } from '../../../../core/i18n/index.js';
import React, { useMemo } from 'react';
import qrcode from '../../../../vendor/qrcode.mjs';

// Generate the QR matrix in the browser, no network, HTML injection or
// external service. The URI contains a confidential enrollment secret.
export default function AuthenticatorQR({ uri }) {
  const copy=useResources($ => $.security.AuthenticatorQR);
  const matrix = useMemo(() => {
    try {
      const qr = qrcode(0,'M');
      qr.addData(uri,'Byte');
      qr.make();
      const size=qr.getModuleCount();
      let path='';
      for(let row=0;row<size;row++) for(let col=0;col<size;col++) {
        if(qr.isDark(row,col)) path+='M'+(col+4)+' '+(row+4)+'h1v1h-1z';
      }
      return {size:size+8,path};
    } catch { return null; }
  },[uri]);
  if(!matrix) return <p>{copy.qr_unavailable_use_the_manual}</p>;
  return <svg role="img" aria-label={copy.authenticator_setup_qr_code} viewBox={'0 0 '+matrix.size+' '+matrix.size} width="240" height="240" shapeRendering="crispEdges">
    <rect width={matrix.size} height={matrix.size} fill="white"/><path d={matrix.path} fill="black"/>
  </svg>;
}
