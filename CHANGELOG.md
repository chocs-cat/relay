# Changelog

## [0.21.0](https://github.com/chocs-cat/relay/compare/v0.20.0...v0.21.0) (2026-12-30)


### Features

* **execute:** rely on CI's gate run when opening a chunk ([#82](https://github.com/chocs-cat/relay/issues/82)) ([d29a22d](https://github.com/chocs-cat/relay/commit/d29a22daa4ec0671b7260d2dc76ee8a2e479799e)), refs [#81](https://github.com/chocs-cat/relay/issues/81)
* run the full gate once per change, not before every unit commit ([#79](https://github.com/chocs-cat/relay/issues/79)) ([2196768](https://github.com/chocs-cat/relay/commit/21967687416e519bd62551c4b253961e1b5b5186)), refs [#78](https://github.com/chocs-cat/relay/issues/78)

## [0.20.0](https://github.com/chocs-cat/relay/compare/v0.19.2...v0.20.0) (2026-12-24)


### Features

* remove the retired relay:release stub ([#68](https://github.com/chocs-cat/relay/issues/68)) ([13ffdfa](https://github.com/chocs-cat/relay/commit/13ffdfad68d5d86436975be132b093f4b0065568)), refs [#45](https://github.com/chocs-cat/relay/issues/45)
* **update:** move to chocs-cat/relay and accept stamps from the old address ([#72](https://github.com/chocs-cat/relay/issues/72)) ([e3af70f](https://github.com/chocs-cat/relay/commit/e3af70f923ff02bbcb2afa9c1ab08506f94c82ec)), refs [#71](https://github.com/chocs-cat/relay/issues/71)

## [0.19.2](https://github.com/johnfoland/relay/compare/v0.19.1...v0.19.2) (2026-12-20)


### Bug Fixes

* **band:** draw the Release button in blue wherever it sits ([#66](https://github.com/johnfoland/relay/issues/66)) ([b5e074d](https://github.com/johnfoland/relay/commit/b5e074dd916431a9709aa13bc254beb6284d1873))

## [0.19.1](https://github.com/johnfoland/relay/compare/v0.19.0...v0.19.1) (2026-12-20)


### Bug Fixes

* **setup:** don't assume AGENTS.md has a Workflow section ([#60](https://github.com/johnfoland/relay/issues/60)) ([4b0baf5](https://github.com/johnfoland/relay/commit/4b0baf5d9d9d2bc14b1847acb487e197bb3c27af))

## [0.19.0](https://github.com/johnfoland/relay/compare/v0.18.0...v0.19.0) (2026-12-20)


### Features

* **band:** draw the relay:update button in the theme's green ([#63](https://github.com/johnfoland/relay/issues/63)) ([bffeb36](https://github.com/johnfoland/relay/commit/bffeb369b9a268cd0b050aadb49a0e8798918900))

## [0.18.0](https://github.com/johnfoland/relay/compare/v0.17.0...v0.18.0) (2026-12-20)


### Features

* **band:** offer relay:update when the repo's relay level is behind ([#61](https://github.com/johnfoland/relay/issues/61)) ([c75e27f](https://github.com/johnfoland/relay/commit/c75e27fc63f35757ffd87fc15ea587a7c71cea0d))

## [0.17.0](https://github.com/johnfoland/relay/compare/v0.16.0...v0.17.0) (2026-12-19)


### Features

* **band:** remove the /exit button ([#58](https://github.com/johnfoland/relay/issues/58)) ([b0c55cb](https://github.com/johnfoland/relay/commit/b0c55cb0303bb72d9f2ba94685f34daeff939510))

## [0.16.0](https://github.com/johnfoland/relay/compare/v0.15.0...v0.16.0) (2026-12-19)


### Features

* **setup:** leave the baseline AGENTS.md sections to the repo's own setup tool ([#55](https://github.com/johnfoland/relay/issues/55)) ([b371def](https://github.com/johnfoland/relay/commit/b371def6771af47aef622caa008189618e093830)), refs [#52](https://github.com/johnfoland/relay/issues/52)

## [0.15.0](https://github.com/johnfoland/relay/compare/v0.14.0...v0.15.0) (2026-12-19)


### ⚠ BREAKING CHANGES

* hand releases to the repo's release tool and retire relay:release ([#44](https://github.com/johnfoland/relay/issues/44))

### Features

* detect issues from the Roadmap section and stop rewriting it ([#49](https://github.com/johnfoland/relay/issues/49)) ([a0af1a7](https://github.com/johnfoland/relay/commit/a0af1a7fbed05b644fd57196e343cdb7c4035a6a)), refs [#41](https://github.com/johnfoland/relay/issues/41)
* hand releases to the repo's release tool and retire relay:release ([#44](https://github.com/johnfoland/relay/issues/44)) ([7e56540](https://github.com/johnfoland/relay/commit/7e56540378b909d796818410cba3128e92fc19fa)), refs [#38](https://github.com/johnfoland/relay/issues/38)
* read the gate from the repo's check command and CI from its workflows ([#51](https://github.com/johnfoland/relay/issues/51)) ([5f3e843](https://github.com/johnfoland/relay/commit/5f3e84336ab7d36c47d5bf7d3c471882f4ab37f5)), refs [#43](https://github.com/johnfoland/relay/issues/43)
* **setup:** ask only for the repository settings relay needs ([#50](https://github.com/johnfoland/relay/issues/50)) ([51414f5](https://github.com/johnfoland/relay/commit/51414f5b21a230b5aec72018fc3853cea6bf0425)), refs [#42](https://github.com/johnfoland/relay/issues/42)
* **setup:** keep the baseline Workflow rule and apply it from the relay section ([#47](https://github.com/johnfoland/relay/issues/47)) ([e8c1d13](https://github.com/johnfoland/relay/commit/e8c1d138f464d25a985c6c62b7407e2d3fa61cfc)), refs [#39](https://github.com/johnfoland/relay/issues/39)
* **setup:** state the chunk-commit exception once in the relay section ([#48](https://github.com/johnfoland/relay/issues/48)) ([d23cea4](https://github.com/johnfoland/relay/commit/d23cea49323fef606f9c2df2cf6c2d17e7e960aa)), refs [#40](https://github.com/johnfoland/relay/issues/40)

## [0.14.0](https://github.com/johnfoland/relay/compare/v0.13.0...v0.14.0) (2026-12-18)


### Features

* **band:** offer /clear after a release ([#36](https://github.com/johnfoland/relay/issues/36)) ([979af57](https://github.com/johnfoland/relay/commit/979af5758aa23a4909c38745568fbc5f8dce9869))

## [0.13.0](https://github.com/johnfoland/relay/compare/v0.12.0...v0.13.0) (2026-12-18)


### Features

* **release:** ask for the merge go-ahead with the structured question tool ([#34](https://github.com/johnfoland/relay/issues/34)) ([e47a7b1](https://github.com/johnfoland/relay/commit/e47a7b1250e2b2733c48995ee2285cd099bb543a))

## [0.12.0](https://github.com/johnfoland/relay/compare/v0.11.0...v0.12.0) (2026-12-18)


### Features

* **band:** offer relay:release when something is releasable ([#32](https://github.com/johnfoland/relay/issues/32)) ([c9bb46d](https://github.com/johnfoland/relay/commit/c9bb46db3481f10baa49022e21f246384bb95904))

## [0.11.0](https://github.com/johnfoland/relay/compare/v0.10.0...v0.11.0) (2026-12-18)


### Features

* **band:** right-aligned /clear and /exit button group ([#30](https://github.com/johnfoland/relay/issues/30)) ([95557be](https://github.com/johnfoland/relay/commit/95557bebc0395d80773efebfc452053b20498092))

## [0.10.0](https://github.com/johnfoland/relay/compare/v0.9.0...v0.10.0) (2026-12-18)


### Features

* **release:** reinstall the released tool locally ([#28](https://github.com/johnfoland/relay/issues/28)) ([fefa849](https://github.com/johnfoland/relay/commit/fefa84948d712d76808d7c1de4a2eed935dfcea3))

## [0.9.0](https://github.com/johnfoland/relay/compare/v0.8.0...v0.9.0) (2026-11-03)


### Features

* **update:** split updates out of setup into a relay:update skill ([#26](https://github.com/johnfoland/relay/issues/26)) ([c28d3c5](https://github.com/johnfoland/relay/commit/c28d3c5a81c1564d34eb844367f020e0278451df))

## [0.8.0](https://github.com/johnfoland/relay/compare/v0.7.0...v0.8.0) (2026-10-30)


### Features

* **setup:** update repos through a stamp and migrations ([#24](https://github.com/johnfoland/relay/issues/24)) ([a6c4f49](https://github.com/johnfoland/relay/commit/a6c4f49ae1914662255c770990d0ee90208ece7b))

## [0.7.0](https://github.com/johnfoland/relay/compare/v0.6.2...v0.7.0) (2026-10-30)


### Features

* scale relay's process to the size of the change ([#22](https://github.com/johnfoland/relay/issues/22)) ([8e27afd](https://github.com/johnfoland/relay/commit/8e27afdef0048084e35aaa6877c29388b8477276))

## [0.6.2](https://github.com/johnfoland/relay/compare/v0.6.1...v0.6.2) (2026-10-27)


### Bug Fixes

* **execute:** queue relay:review only after CI is green ([#20](https://github.com/johnfoland/relay/issues/20)) ([e5df051](https://github.com/johnfoland/relay/commit/e5df051f28c9af4d43ab2564c1a20bb1ba52d9ba))

## [0.6.1](https://github.com/johnfoland/relay/compare/v0.6.0...v0.6.1) (2026-10-20)


### Bug Fixes

* **execute:** drop the pr-body-md skill reference ([#18](https://github.com/johnfoland/relay/issues/18)) ([cc86d38](https://github.com/johnfoland/relay/commit/cc86d383b27e975006535461e52bc3c9591ce8c2))

## [0.6.0](https://github.com/johnfoland/relay/compare/v0.5.1...v0.6.0) (2026-10-20)


### Features

* **relay-band:** offer /clear once a turn hands off ([#16](https://github.com/johnfoland/relay/issues/16)) ([a4b1bd5](https://github.com/johnfoland/relay/commit/a4b1bd53ce4d66f1f9c6aa7f7de0df8c8ee59809))

## [0.5.1](https://github.com/johnfoland/relay/compare/v0.5.0...v0.5.1) (2026-10-20)


### Bug Fixes

* **relay-band:** draw the go button as one chip again ([#14](https://github.com/johnfoland/relay/issues/14)) ([4ad2446](https://github.com/johnfoland/relay/commit/4ad24465f0f773f13eceacdd1ea415211679d322))

## [0.5.0](https://github.com/johnfoland/relay/compare/v0.4.0...v0.5.0) (2026-10-20)


### Features

* **relay-band:** draw the go button as a split pill ([#12](https://github.com/johnfoland/relay/issues/12)) ([11c4216](https://github.com/johnfoland/relay/commit/11c421650328dfc61c9330167096e6450f997e32))

## [0.4.0](https://github.com/johnfoland/relay/compare/v0.3.0...v0.4.0) (2026-10-14)


### Features

* **relay-band:** show the queued step beside the go button ([#10](https://github.com/johnfoland/relay/issues/10)) ([1e3de77](https://github.com/johnfoland/relay/commit/1e3de77b5e6709a5a7a3975f56cd92bd524acc82)), closes [#9](https://github.com/johnfoland/relay/issues/9)

## [0.3.0](https://github.com/johnfoland/relay/compare/v0.2.1...v0.3.0) (2026-10-14)


### Features

* **relay-band:** draw the go button as a chip ([#7](https://github.com/johnfoland/relay/issues/7)) ([b912390](https://github.com/johnfoland/relay/commit/b912390809024126505b6b1a6a77a957e51a6995))

## [0.2.1](https://github.com/johnfoland/relay/compare/v0.2.0...v0.2.1) (2026-10-13)


### Bug Fixes

* **relay-band:** show the band again after /clear ([#5](https://github.com/johnfoland/relay/issues/5)) ([652a89e](https://github.com/johnfoland/relay/commit/652a89e2f28e475d59170e6bbd782a92f95dc354))

## [0.2.0](https://github.com/johnfoland/relay/compare/v0.1.0...v0.2.0) (2026-10-13)


### Features

* add relay-band, a Claude Code button that runs relay:go in a fresh session ([#3](https://github.com/johnfoland/relay/issues/3)) ([e62bfa0](https://github.com/johnfoland/relay/commit/e62bfa09ee99981d0a16d99dc0e936f4550c774e))

## 0.1.0 (2026-10-10)


### Features

* relay plugin for Claude Code and Codex ([22f2b6a](https://github.com/johnfoland/relay/commit/22f2b6a0d11f4a9a9a88a20dd016028304df0292))
