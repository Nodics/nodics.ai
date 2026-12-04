# Nodics Platform

`nodics.platform` is an independently versioned backend runtime group extending
`nodics.foundation`. It hosts authenticated platform APIs, Profile integration,
BackOffice registration/discovery, Axis backend metadata, the installed-runtime
Application Builder capability, documentation import/delivery, and other
explicitly approved platform capabilities.

The Platform group owns the backend composition. The Profile, BackOffice, Axis
and Installer modules each publish their own documentation source through the
`documentation` section of their data manifest. The independent frontend
projects render those records. External content packs keep their own source.

The platform group composes `profile`, `backoffice`, `axis`, and `installer`.
The `installer` child module is not the public first-machine bootstrap package;
that remains in the standalone `nodics.installer` repository for beginner
`npx` usage before `nodics.ai` exists locally.
