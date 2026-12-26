import Foundation
import AppKit
typealias Json = [String:Any]
typealias Col = NSColor
func rgb(_ a:Int) -> Col {
    Col(srgbRed:CGFloat(a >> 16)/255,green:CGFloat((a>>8)&255)/255,blue:CGFloat(a&255)/255,alpha:1)
}
let bg=rgb(0x101b29), paper=rgb(0x162435), rule=rgb(0x34495b)
let text=rgb(0xe7f0fa), muted=rgb(0xadc2d4), mint=rgb(0x80deec), skin=rgb(0xffbf91), gray=rgb(0x566e86)
func json(_ name:String) -> Json {
    try! JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:"qa/"+name+".json"))) as! Json
}
func plate(_ name:String, _ width:Int,_ height:Int,draw:()->Void) {
    let bitmap=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:width,pixelsHigh:height,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
    bitmap.size=NSSize(width:width,height:height)
    NSGraphicsContext.saveGraphicsState()
    let context=NSGraphicsContext(bitmapImageRep:bitmap)!
    NSGraphicsContext.current=context
    context.imageInterpolation = .high
    context.shouldAntialias=true
    bg.setFill()
    NSRect(x:0,y:0,width:width,height:height).fill()
    draw()
    context.flushGraphics()
    NSGraphicsContext.restoreGraphicsState()
    try! bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"preview/"+name+".png"))
}
func label(_ string:String, _ x:CGFloat,_ y:CGFloat, _ size:CGFloat,_ color:Col=text,_ align:CGFloat=0,_ weight:NSFont.Weight = .medium) {
    let s=NSAttributedString(string:string,attributes:[.font:NSFont.systemFont(ofSize:size,weight:weight),.foregroundColor:color])
    s.draw(at:NSPoint(x:x-s.size().width*align,y:y-s.size().height*0.5))
}
func line(_ pts:[NSPoint],_ color:Col,_ width:CGFloat) {
    let p=NSBezierPath()
    p.lineWidth=width
    p.lineCapStyle = .round
    p.lineJoinStyle = .round
    p.move(to:pts[0])
    for a in pts.dropFirst(){p.line(to:a)}
    color.setStroke()
    p.stroke()
}
func dot(_ p:NSPoint, _ radius:CGFloat,_ color:Col) {
    color.setFill()
    NSBezierPath(ovalIn:NSRect(x:p.x-radius,y:p.y-radius,width:2*radius,height:2*radius)).fill()
}
func panel(_ name:String,_ x:CGFloat,_ y:CGFloat,_ w:CGFloat,_ h:CGFloat,_ bias:CGFloat=0) {
    let img=NSImage(contentsOfFile:"qa/"+name+".png")!
    let width=img.size.height*w/h
    let crop=NSRect(x:0.5*(img.size.width-width)+bias*img.size.width,y:0,width:width,height:img.size.height)
    img.draw(in:NSRect(x:x,y:y,width:w,height:h),from:crop,operation:.copy,fraction:1)
}
func grid(_ file:String,_ row:[(String,String,CGFloat)],_ width:Int,_ height:Int) {
    plate(file,(width+5)*row.count-5,height+112) {
        for (i,(caption,src,bias)) in row.enumerated(){
            let x=CGFloat(i*(width+5)),w=CGFloat(width),h=CGFloat(height)
            panel(src,x,0,w,h,bias)
            label(caption,x+w/2,h+55,44,i==row.count-1 ? mint:text,0.5,.semibold)
        }
    }
}
grid("Meshy",[("Meshy T3","raw/WireRight",0),("Blender v2","prev/WireRight",0),("Blender v3","now/WireRight",0)],1150,1600)
grid("Nape",[("Gáy và vai  ·  v2","prev/stem",0),("Gáy và vai  ·  v3","now/stem",0)],1408,1408)
grid("Profile",[("Blender v2","prev/fullside",0),("Blender v3","now/fullside",0)],1250,1408)
grid("Curls",[("Trái","now/WireLeft",0),("Sau","now/WireBack",0),("Phải","now/WireRight",0)],1580,1600)
grid("Face",[("Chính diện","now/face",0),("Nhìn từ dưới","now/low",0),("Sau đầu","now/rear",0)],1408,1408)
let data=json("fit")
plate("Dome",2400,1450) {
    label("Vòm tóc",68,1370,64,text,0,.bold)
    label("Mặt cắt dọc qua giữa đầu",389,1367,40,muted)
    for (n,c,s) in [(1700,mint,"Tóc"),(1990,skin,"Đầu và cổ")]{
        let x=CGFloat(n)
        line([NSPoint(x:x,y:1368),NSPoint(x:x+57,y:1368)],c,6)
        label(s,x+78,1368,38)
    }
    line([NSPoint(x:68,y:1299),NSPoint(x:2332,y:1299)],rule,2)
    for (i,key) in ["v2","v3"].enumerated() {
        let part=json(key+"-section")
        let report=data[key] as! Json
        let x0=CGFloat(1200*i),xc=x0+602
        let yc:CGFloat=561,f:CGFloat=4.84
        let origin=NSPoint(x:xc,y:yc)
        func project(_ a:[Double])->NSPoint { NSPoint(x:xc+f*(8-a[1]),y:yc+f*(a[0]-1148)) }
        let limits=NSRect(x:x0+54,y:66,width:1092,height:1109)
        paper.setFill()
        limits.fill()
        label("Blender "+key,x0+65,1239,46,i==0 ? text:mint,0,.semibold)
        NSGraphicsContext.saveGraphicsState()
        NSBezierPath(rect:limits).addClip()
        for (item,colour) in [("Body",gray),("Head",skin),("Hair",mint)] {
            let block=part[item] as! Json
            let path=NSBezierPath()
            path.lineWidth=item=="Body" ? 2.6:4.3
            path.lineCapStyle = .round
            let edges=block["segments"] as! [[[Double]]]
            for pair in edges {
                path.move(to:project(pair[0]))
                path.line(to:project(pair[1]))
            }
            colour.setStroke()
            path.stroke()
        }
        for loc in ["apex","upper_rear"] {
            let g=report[loc] as! Json
            let skinPt=project(g["head"] as! [Double]),hairPt=project(g["hair"] as! [Double])
            let dist=String(format:"%.1f",g["mm"] as! Double).replacingOccurrences(of:".",with:",") + " mm"
            let top=loc=="apex"
            let idx=top ? "Đỉnh đầu":"Sau đầu"
            let p1=NSPoint(x:xc+(top ? 0:289),y:top ? 1111:1059)
            let p2=NSPoint(x:xc+(top ? -171:322),y:p1.y)
            let p3=NSPoint(x:xc+(top ? -184:334),y:p1.y)
            line([origin,skinPt],rule,2)
            line([skinPt,hairPt],text,3.5)
            line([hairPt,p1,p2],muted,2.6)
            dot(skinPt,4.25,skin)
            dot(hairPt,4.25,mint)
            label(idx,p3.x,p3.y+26,29,muted,top ? 1:0)
            label(dist,p3.x,p3.y-20,41,text,top ? 1:0,.semibold)
        }
        dot(origin,5,muted)
        let len=50*f*1255/1700
        let a=NSPoint(x:x0+107,y:165),b=NSPoint(x:x0+107+len,y:165)
        line([a,b],muted,3)
        for p in [a,b] {line([NSPoint(x:p.x,y:p.y-7),NSPoint(x:p.x,y:p.y+7)],muted,3)}
        label("50 mm",x0+107+len*0.5,122,27,muted,0.5)
        NSGraphicsContext.restoreGraphicsState()
    }
}
