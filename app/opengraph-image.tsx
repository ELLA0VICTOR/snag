import { ImageResponse } from "next/og";

export const alt = "Snag — Buy what breaks least";
export const size = { width:1200,height:630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(<div style={{ display:"flex", flexDirection:"column", justifyContent:"center", width:"100%", height:"100%", background:"#040404", color:"#fff", padding:"80px 100px", fontFamily:"sans-serif" }}>
    <div style={{ display:"flex", fontWeight:600, fontSize:36, marginBottom:50 }}>Snag</div>
    <div style={{ display:"flex", fontSize:96, letterSpacing:-6, lineHeight:1.03 }}>Buy what breaks</div>
    <div style={{ display:"flex", color:"#9ee771", fontSize:96, letterSpacing:-6, lineHeight:1.03 }}>least.</div>
    <div style={{ display:"flex", color:"#a6a6ab", fontSize:29, marginTop:36 }}>See the reviews behind each product’s failures.</div>
  </div>,size);
}
