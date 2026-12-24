# Changelog

## [1.0.0](https://github.com/miterial/ai-for-developers-project-387/compare/v0.8.0...v1.0.0) (2026-12-24)


### ⚠ BREAKING CHANGES

* **ci:** calendar-page-speed now creates or updates GitHub issues and records audit results automatically.

### Features

* **ci:** audit calendar page speed and publish issues ([441d577](https://github.com/miterial/ai-for-developers-project-387/commit/441d5779f0ace39246268b588d688d6857406d1f))

## [0.8.0](https://github.com/miterial/ai-for-developers-project-387/compare/v0.7.0...v0.8.0) (2026-12-24)


### Features

* **ci:** add scheduled issue audit workflow ([a4c9bce](https://github.com/miterial/ai-for-developers-project-387/commit/a4c9bce45568ebd45084c87a912f9b9d6ade6f1a))
* **ci:** measure calendar page load speed ([668e5ec](https://github.com/miterial/ai-for-developers-project-387/commit/668e5ecd8dd145b282b0ecfe363ccd0a4605ba3f))
* **ci:** run lighthouse against Render calendar page ([ac8e8f1](https://github.com/miterial/ai-for-developers-project-387/commit/ac8e8f15bdfa9815e6843257283d011ebee51d30))


### Bug Fixes

* **ci:** keep speed database out of report artifact ([d49de51](https://github.com/miterial/ai-for-developers-project-387/commit/d49de5184f6d2d61b802ff1c51efcbf77723548b))

## [0.7.0](https://github.com/miterial/ai-for-developers-project-387/compare/v0.6.0...v0.7.0) (2026-12-24)


### Features

* **#13:** scroll and focus guest name input after slot selection ([b8ac402](https://github.com/miterial/ai-for-developers-project-387/commit/b8ac4025cce4c8d1d86d26878b2c75a8d215b5d5))

## [0.6.0](https://github.com/miterial/ai-for-developers-project-387/compare/v0.5.0...v0.6.0) (2026-12-24)


### Features

* **#12:** change primary color to red ([669f5bd](https://github.com/miterial/ai-for-developers-project-387/commit/669f5bdefb64ed221eded081c9e86d2747f573b3))
* **#12:** make booking calendar compact and side by side ([53445fd](https://github.com/miterial/ai-for-developers-project-387/commit/53445fdc5ae9f5adc5f7d06aa4a5ebf77977b96c))
* **ci:** add browser artifact and update review instructions ([0507f5f](https://github.com/miterial/ai-for-developers-project-387/commit/0507f5f75b1c22b2d00be30c2860a062360c9ffa))
* **ci:** add independent pull request auto-review ([ea8b62d](https://github.com/miterial/ai-for-developers-project-387/commit/ea8b62d6995090776b73b5cf700050af822e67cf))
* **ci:** add per-PR agent attempt budget and outcomes ([7132c01](https://github.com/miterial/ai-for-developers-project-387/commit/7132c011a27ab0248b93f387c598239e541d4c38))
* **ci:** add pull request rate limits before model calls ([cf60a9e](https://github.com/miterial/ai-for-developers-project-387/commit/cf60a9e0a727158982e5f8ef5652ed46c367a896))
* **ci:** harden PR auto-review workflow ([d528520](https://github.com/miterial/ai-for-developers-project-387/commit/d528520ddda42749f8ad6c4be20507268d19c0ed))


### Bug Fixes

* **ci:** exclude generated changelog from link checks ([9386157](https://github.com/miterial/ai-for-developers-project-387/commit/93861578edd7e2f9e2bf565a3bd93c08d6a16dea))
* **ci:** raise OpenCode timeout to 20 minutes ([f9549ed](https://github.com/miterial/ai-for-developers-project-387/commit/f9549ed3148a123ab85885c271562f28344bd800))
* **ci:** raise OpenCode timeout to 60 minutes ([76262bb](https://github.com/miterial/ai-for-developers-project-387/commit/76262bb273ab665285d914eecb948c2359d7b092))
* **ci:** raise PR review timeout to 60 minutes ([9a62442](https://github.com/miterial/ai-for-developers-project-387/commit/9a6244217b08b7cbee3a3e12d7a823bbe11efe35))
* **ci:** use GITHUB_TOKEN for git pushes and pull requests ([0b58f74](https://github.com/miterial/ai-for-developers-project-387/commit/0b58f742b0442bd3fa22d37cd8abed284f9dce4b))

## [0.5.0](https://github.com/miterial/ai-for-developers-project-387/compare/v0.4.0...v0.5.0) (2026-12-24)


### Features

* **ci:** add OpenCode auto-triage workflow ([a5457a6](https://github.com/miterial/ai-for-developers-project-387/commit/a5457a6cbac9951d7591e7688f127dd6c59cc87d))


### Bug Fixes

* **ci:** separate GitHub tokens for agent operations ([54e5f6e](https://github.com/miterial/ai-for-developers-project-387/commit/54e5f6e544b09b1122dca20a9ea316a7c0d0e3bc))

## [0.4.0](https://github.com/miterial/ai-for-developers-project-387/compare/v0.3.0...v0.4.0) (2026-12-23)


### Features

* **ci:** align OpenCode workflow with agent requirements ([1e1552a](https://github.com/miterial/ai-for-developers-project-387/commit/1e1552a3bd424e2a0c5d1f27cb13e38a0e722bbe))
* import call booking app from project 386 ([746b165](https://github.com/miterial/ai-for-developers-project-387/commit/746b165df1b7e45f7e10a20a451241e5a3efdd68))


### Bug Fixes

* **ci:** allow posting OpenCode replies ([6087de2](https://github.com/miterial/ai-for-developers-project-387/commit/6087de279d1558efd7e9cd707b3dbb94dbbf213a))
* **ci:** reduce OpenCode job timeout to 5 minutes ([b594996](https://github.com/miterial/ai-for-developers-project-387/commit/b5949969781025e8b4c73a9d2728e60742b70b10))

## [0.3.0](https://github.com/miterial/ai-for-developers-project-386/compare/v0.2.0...v0.3.0) (2026-12-20)

### Features

* **#24:** polish meeting types and slot picker UI ([c483ddd](https://github.com/miterial/ai-for-developers-project-386/commit/c483ddd4a541a8c32fbf2879689c4ee2f8909815))

## 0.2.0 (2026-12-20)

### Features

* **#13:** add guest slot browsing for meeting types ([ab1dda4](https://github.com/miterial/ai-for-developers-project-386/commit/ab1dda4e5cd485d8e2c9fb61c745b6267cfdcb05))
* **#14:** add calendar owner meeting types screen ([6b561b7](https://github.com/miterial/ai-for-developers-project-386/commit/6b561b777c4e82bbde84442d16812ec139c99882))
* **#15:** add guest booking confirmation ([22e4d0e](https://github.com/miterial/ai-for-developers-project-386/commit/22e4d0eef08bcd3b0477804651ebcf86c2fd98c3))
* **#16:** prevent overlapping bookings and handle conflicts ([282a852](https://github.com/miterial/ai-for-developers-project-386/commit/282a8525c3d08a3d382b8a4a545b63d182de0eb5))
* **#17:** add calendar owner upcoming bookings ([fe01874](https://github.com/miterial/ai-for-developers-project-386/commit/fe018746f880ddc6cda79000cabcafe91056e7ed))
* **#19:** automate real-app browser scenario ([914bd9e](https://github.com/miterial/ai-for-developers-project-386/commit/914bd9e7947184622830a6e6900962d6626ad0a2))
* **#20:** set up release-please automation ([4de72f6](https://github.com/miterial/ai-for-developers-project-386/commit/4de72f630df4fd29b535629bc3555c2e4075c624))
* **#21:** add TypeSpec contract with generated OpenAPI and client SDK ([45a0468](https://github.com/miterial/ai-for-developers-project-386/commit/45a0468cb2c2c632388e7623046c94e47cdd46e2))
* **#22:** verify SDK usage and contract conformance ([658f36c](https://github.com/miterial/ai-for-developers-project-386/commit/658f36c208d9140a1eb485d3af4b6c1af983f0d2))
* add landing page with stub booking route ([c65e246](https://github.com/miterial/ai-for-developers-project-386/commit/c65e246cdcd41c1e794690fd74a51a795c02ab55))
* scaffold backend and frontend ([6ff9b81](https://github.com/miterial/ai-for-developers-project-386/commit/6ff9b810adc81a878a313906241832cf05cb05cc))

### Bug Fixes

* **#12:** address code review findings ([d019c09](https://github.com/miterial/ai-for-developers-project-386/commit/d019c09ba88fe6711b9800a27841b59ed9dbda85))
* gitignore ([b88d924](https://github.com/miterial/ai-for-developers-project-386/commit/b88d9245e130d29b2b83c4b23ab6aad1708e6fed))
