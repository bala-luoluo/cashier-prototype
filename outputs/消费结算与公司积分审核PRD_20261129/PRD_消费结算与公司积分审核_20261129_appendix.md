---
linked-prd: PRD_消费结算与公司积分审核_20261129.md
---
# 消费结算与公司积分审核附录

主文档：[[PRD_消费结算与公司积分审核_20261129]]。

## A2 角色与职责
|角色|职责|
|---|---|
|账房|提交预定、处理垫付还款、提交退款及公司积分调整申请|
|财务|审核公司积分新增／扣除，给出通过或退回及备注|
|消费结算确认人员|确认现金／余额相关预定及退款，保留确认记录|
原型沿用默认财务演示展示。实际人员身份与权限以正式系统为准。

## A3 资料流与关联
```mermaid
flowchart LR
 A[预定订单] --> B[退款申请]
 B --> C[现金余额审核]
 C --> D[资金流水]
 A --> E[积分退款及备注]
 E --> F[原扣款户口积分流水]
 G[公司积分申请] --> H[财务审核记录]
 H -->|通过| I[公司积分总流水]
 H -->|退回| J[仅留操作记录]
```
- 订单、退款申请、还款明细、审核记录及流水应可关联追溯。
- 原型使用本地数据与演示人员；生产环境需要服务端身份校验、事务及幂等保护。

## A4 一致性要求
- 通过审核时，状态变更与余额、流水写入应一次完成；失败不能部分成功。
- 不允许前端传入角色值替代正式身份校验。
- 申请人和审核人分离是当前原型的校验约束，正式权限策略需业务验收。

## A7 业务实体关系
```mermaid
erDiagram
 RESERVATION ||--o{ REPAYMENT : contains
 RESERVATION ||--o{ REFUND : requests
 REFUND ||--o| REVIEW : reviewed
 POINTS_REQUEST ||--o| REVIEW : reviewed
 REVIEW ||--o{ LEDGER : approved_posts
```

## A9 待验收边界
- 退回后重新编辑、再次提交或撤回公司积分申请不属于本轮新增范围。
- 垫付已还款订单退款目前仍需先核对还款，未新增自动冲销已还款路径。
- 积分退款恢复原扣款批次及原有效期，已完成引擎级多批次与到期边界检查。公司总积分及已使用积分统计未获得新的独立口径确认：暂沿用现有积分增减联动与统计规则，不将本次批次恢复理解为额外修改这两项统计。
- 原型对部分还款及混合方式还清的展示口径见主文档P2，需随业务验收确认。

## A11 相关资源
- [历史合并PRD](https://bala-luoluo.github.io/cashier-prototype/prd/merged-20261127.html)
- [银头与资金流水补充](https://bala-luoluo.github.io/cashier-prototype/prd/funds-20261128.html)
- [PRD阅读索引](https://bala-luoluo.github.io/cashier-prototype/prd/index.html)
- [交互原型](https://bala-luoluo.github.io/cashier-prototype/)
