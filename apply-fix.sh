#!/bin/bash
# Fix: Skip ImageEditor for Transform to avoid CORS issues

echo "Applying fix to skip ImageEditor for Transform action..."

# Backup original file
cp entrypoints/sidepanel/App.tsx entrypoints/sidepanel/App.tsx.backup

# Apply patch using sed
sed -i '' '582,586s/.*/      } else if (action === '\''transform'\'') {\
         \/\/ Transform trực tiếp, skip ImageEditor để tránh CORS issues\
         const instructions = prompt('\''Enter transformation instructions (or leave empty for default):'\'') || '\''Enhance and professionally remix this product image.'\'';\
         handleRunAnalysis(undefined, undefined, true, instructions, { imageUrl, pageUrl, pageTitle });\
      } else {\
         \/\/ Fallback: mở ImageEditor cho các action khác\
         setEditorData({ imageUrl, pageUrl, pageTitle, action });\
         setView('\''editor'\'');\
      }/' entrypoints/sidepanel/App.tsx

echo "✅ Fix applied!"
echo "Backup saved to: entrypoints/sidepanel/App.tsx.backup"
echo ""
echo "Now rebuild the extension:"
echo "  npm run build"
