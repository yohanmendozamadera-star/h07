import "server-only";
import PDFDocument from "pdfkit";

type TicketData={companyName:string;movementId:string;plate:string;entryAt:string;rateName:string;rateAmount:number;clientName?:string|null};
const money=(value:number)=>new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(value);
const date=(value:string)=>new Intl.DateTimeFormat("es-CO",{dateStyle:"medium",timeStyle:"short",timeZone:"America/Bogota"}).format(new Date(value));

export function buildParkingEntryTicketPdf(data:TicketData):Promise<Buffer>{return new Promise((resolve,reject)=>{const doc=new PDFDocument({size:[226.77,420],margin:18});const chunks:Buffer[]=[];doc.on("data",c=>chunks.push(c));doc.on("end",()=>resolve(Buffer.concat(chunks)));doc.on("error",reject);
doc.fillColor("#06295f").font("Helvetica-Bold").fontSize(20).text(data.companyName,{align:"center"});doc.fillColor("#089db5").fontSize(10).text("VOLANTE DE INGRESO - PARQUEADERO",{align:"center"});doc.moveDown();doc.strokeColor("#9bdbea").moveTo(18,doc.y).lineTo(208,doc.y).stroke();doc.moveDown();
doc.fillColor("#111827").font("Helvetica-Bold").fontSize(10).text("PLACA",{align:"center"});doc.fontSize(28).text(data.plate.toUpperCase(),{align:"center"});doc.moveDown(.5);
const y=doc.y;doc.roundedRect(18,y,190,92,8).fillAndStroke("#f0f9ff","#bae6fd");doc.fillColor("#111827").font("Helvetica").fontSize(9).text(`Entrada: ${date(data.entryAt)}`,28,y+14,{width:170}).text(`Tarifa: ${data.rateName}`,28,y+34,{width:170}).text(`Valor base: ${money(data.rateAmount)}`,28,y+54,{width:170}).text(`Cliente: ${data.clientName||"Ocasional"}`,28,y+74,{width:170});doc.y=y+108;
doc.font("Helvetica-Bold").fontSize(11).fillColor("#06295f").text(`Código: ${data.movementId.slice(0,8).toUpperCase()}`,{align:"center"});doc.moveDown();doc.font("Helvetica").fontSize(8).fillColor("#4b5563").text("Conserve este volante y preséntelo al retirar el vehículo.",{align:"center"}).moveDown(.5).text("El valor final depende del tiempo de permanencia y de la tarifa aplicada.",{align:"center"});doc.moveDown();doc.fontSize(7).fillColor("#6b7280").text("Generado por H07 App",{align:"center"});doc.end()})}

