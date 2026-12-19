# Agora Web

Declares the Agora storefront browser endpoint and its Commerce receiver binding.

Keep browser-origin defaults and the frontend package binding here. The shared domain Commerce receiver declaration governs participating backend services. The experience repository owns the executable storefront.

Use the existing launch TLS selection for the storefront origin. The shared
port binding stays the same. A receiver denial still takes precedence.
Profile separately requires explicit signup admission and a secure browser.
