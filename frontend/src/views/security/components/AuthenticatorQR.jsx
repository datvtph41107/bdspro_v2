import React, { useMemo } from 'react';
import qrcode from '../../../vendor/qrcode.mjs';

// Generate the QR matrix in the browser, no network, HTML injection or
// external service. The URI contains a confidential enrollment secret.
export default function AuthenticatorQR({ uri }) {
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
  if(!matrix) return <p>QR unavailable. Use the manual setup key.</p>;
  return <svg role="img" aria-label="Authenticator setup QR code" viewBox={'0 0 '+matrix.size+' '+matrix.size} width="240" height="240" shapeRendering="crispEdges">
    <rect width={matrix.size} height={matrix.size} fill="white"/><path d={matrix.path} fill="black"/>
  </svg>;
}
