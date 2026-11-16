## ADDED Requirements

### Requirement: Redis临时状态具备用途与期限
系统 MUST 为登录口令、扫码过程、尝试计数和反馈上传票据设置用途明确的键空间、账号绑定、有效期和原子状态操作。

#### Scenario: 票据自然过期
- **WHEN** 登录或上传票据达到expires_at
- **THEN** 票据失效并由Redis TTL清理，原业务期限保持一致

### Requirement: 一次性登录具备持久消费去重
系统 MUST 在验证票据证明后原子领取Redis票据，并在PostgreSQL事务中通过唯一login_ticket_hash确认最终会话。

#### Scenario: 两个API并发消费同一登录口令
- **WHEN** 两个实例同时提交同一有效口令
- **THEN** 主库最多确认一个有效会话消费结果

#### Scenario: Redis恢复出已消费票据
- **WHEN** AOF恢复使票据状态回到消费之前
- **THEN** PostgreSQL已有消费记录阻止再次生成新会话

### Requirement: 扫码重试保持证明与会话绑定
系统 MUST 校验poll_secret、nonce、票据状态、auth_version和账号状态，向持有正确证明的客户端返回同一有效会话的重试结果。

#### Scenario: 客户端在领取响应丢失后重试
- **WHEN** 正确客户端对仍在有效期内的已确认扫码票据重试
- **THEN** 返回原有效会话，账号与会话归属一致

#### Scenario: 撤销后重放扫码票据
- **WHEN** 原会话已撤销且Redis仍保留票据
- **THEN** 登录结果保持失效，持久消费记录保留到票据安全清理时间

### Requirement: 限流计数与窗口原子更新
系统 MUST 使用Lua或等价原子操作同时处理计数、首次窗口和TTL，并保留既有各场景的限流阈值。

#### Scenario: 同一窗口并发请求
- **WHEN** 多个实例同时更新相同限流键
- **THEN** 窗口内计数正确累计，TTL与窗口规则一致

### Requirement: Redis故障时按用途降级
系统 MUST 对临时认证状态错误采取受控失败，对展示缓存错误回源数据库，并记录状态故障和告警。

#### Scenario: 状态实例内存达到上限
- **WHEN** noeviction策略拒绝新增认证状态
- **THEN** 请求返回明确可重试错误并记录告警，认证流程保持校验边界

### Requirement: 会话与票据清理保留防重放边界
系统 MUST 保留撤销会话到关联票据有效期及缓冲窗口结束，迁移有效临时状态时使用剩余TTL。

#### Scenario: 切换期间迁移扫码过程
- **WHEN** 原票据还剩两分钟有效期
- **THEN** Redis中的迁移票据保留原expires_at及剩余期限
