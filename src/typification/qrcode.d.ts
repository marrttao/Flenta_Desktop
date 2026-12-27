declare module 'qrcode' {
  const QRCode: { toDataURL(text: string, options?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H'; width?: number; margin?: number }): Promise<string> }
  export default QRCode
}
