import type { Request, Response } from 'express'
import { widgetScript } from '../public/widgetScript.js'

export function serveWidgetScript(_req: Request, res: Response) {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=300')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.send(widgetScript)
}

export function serveWidgetDemo(req: Request, res: Response) {
  const key = String(req.query.key || '').replace(/[^a-zA-Z0-9_-]/g, '')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>THEO widget demo</title>
    <style>body{font-family:system-ui;margin:40px;color:#1a1228}code{background:#f4f2f7;padding:2px 6px;border-radius:6px}</style>
  </head>
  <body>
    <h1>Hotel website (demo)</h1>
    <p>This page is a stand-in for a customer site. The chat bubble is the THEO widget.</p>
    ${key ? `<script src="/widget.js" data-theo-key="${key}" async></script>` : '<p>Add <code>?key=YOUR_PUBLIC_KEY</code> to the URL.</p>'}
  </body>
</html>`)
}