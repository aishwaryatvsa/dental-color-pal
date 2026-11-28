# AcuShade AI

Create a professional, modern, and clinical web application dashboard named "AcuShade" for AI-powered dental shade-matching. 

The aesthetic should be clean, medical-grade, and trustworthy, using a color palette of deep navy blue, crisp medical white, and teal accent badges.

Key Features & UI Requirements:

1. Header / Navigation: Display the "AcuShade" logo with a tooth/optics icon, a tagline ("Precision VITA 3D-MASTER Shade Matching"), and a status badge ("System Online").

2. Hero / Upload Section: A prominent, sleek drag-and-drop file uploader component where clinicians can upload a clinical photo containing a natural tooth next to the achromatic reference card (QR code + neutral gray, white, and black patches).

3. Live Processing Pipeline Visualizer: When an image is uploaded, show a simulated 4-step progress indicator with status checkmarks:

   - Step 1: QR Code Spatial Scale Registration (15mm anchor)

   - Step 2: Neutral Gray Patch Exposure & Lighting Normalization

   - Step 3: Automated Tooth Region of Interest (ROI) Isolation

   - Step 4: CIELAB Color Space Conversion & ΔE Euclidean Matching

4. Diagnostic Results Panel: Once processed, display a professional clinical report card featuring:

   - Primary Result Card: Optimal VITA 3D-MASTER Shade Match (e.g., "2M2" or "1M1") highlighted cleanly in a large badge.

   - Metrics Grid: Colorimetric Distance (ΔE Error value, e.g., 2.15), and Extracted CIELAB values (L*, a*, b*).

   - Visual Preview Box: Side-by-side view showing the Original Photo and the Processed Output featuring green bounding boxes around the QR code and red bounding boxes around the tooth ROI.

5. Export & Actions: Buttons to "Download Clinical Report (PDF)", "Copy Diagnostic Data", and "Analyze Another Image".

6. Footer: Standard clinical disclaimer and copyright for AcuShade AI.

Use Tailwind CSS, Lucide React icons, and ensure the layout is fully responsive, polished, and interactive.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://dental-color-pal.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/95a565e5-fa96-5811-84aa-9d2c350faf84).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
