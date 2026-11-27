+++
title = 'Webhook：支付结果如何可靠地通知系统'
date = 2026-11-27T09:45:32+09:00
draft = false
categories = ['system-design']
tags = ['system-design']
description = '从支付成功却订单未更新的问题出发，讲清 Webhook 的业务场景、收益与接入成本，用可运行示例解释验签、幂等和事务，以及用户最终能感受到什么。'
+++

在一个购物网站付款，支付 App 已经显示扣款成功，商店页面却还在转圈。此时关闭页面，订单还会更新吗？再点一次“支付”，会不会付两遍？

问题出在：**钱由支付平台处理，订单由商户系统管理，用户又在另一个浏览器或 App 里操作。** 三方看到结果的时间可能不同。一次支付请求返回，也未必代表银行认证、异步处理和订单更新都已完成。

Webhook 就是连接这些系统的一种常见办法：**有事情发生时，由知道结果的一方向事先约定的地址发通知。** 用在支付里，就是支付平台在付款状态变化后，主动请求商户的后端接口。

它看起来只是一个 HTTP 请求，但要让“收到通知”可靠地变成“订单已付款”，还有几个关键细节。

## 为什么需要 Webhook

### 总不能一直问：付好了没有？

假设商户已经创建订单，现在要知道用户有没有付钱。

一种办法是定时向支付平台查询，这叫 **轮询（polling）**。每隔几秒问一次：“这笔支付完成了吗？”它容易理解，也适合查漏补缺，但即使状态没变化，系统仍要持续发请求。

例如有 10,000 笔订单同时等待付款，每 2 秒查一次，粗略就是每秒 5,000 次查询，还没算重试和其他业务。把查询间隔调长，请求少了，用户等待状态更新的时间也会变长。

另一种办法是约定：“支付完成后，你来通知我。”商户在平台登记一个地址，例如：

```text
https://shop.example.com/webhooks/stripe
```

支付平台产生相关事件后，向这个地址发送 HTTP POST，请求体通常是 JSON。商户验明来源、更新订单，再返回 HTTP 状态码告诉平台是否接收成功。没有状态变化时，就不用为了等通知不停查询。

**Webhook 是一种系统间通信模式，不是一门编程语言，也不是必须购买的中间件。** 接口可以用 Java、Node.js、Python 等实现；通常复用 HTTP、HTTPS、JSON 和已有数据库。

### 哪些业务适合主动通知

| 场景 | 发生的事件 | 接收方接着做什么 |
| --- | --- | --- |
| 支付与订阅 | 付款成功、退款、续费失败 | 更新订单、开通权益、提醒续费 |
| 物流 | 包裹发出、签收 | 更新配送进度、通知买家 |
| 代码协作 | 代码推送、PR 创建 | 通知外部 CI 系统或协作工具 |
| 长任务 | 文件转换、报告生成完成 | 更新任务结果，通知用户查看 |

这些场景的共同点是：**结果由另一个系统掌握，完成时间未必可预测，接收方希望及时采取行动。** 如果只是用户点开页面读取一次稳定数据，普通 API 就很合适，不必为了使用 Webhook 改造一遍。

## 支付过程中，通知究竟发给谁

Webhook 通常走的是 **支付平台 → 商户后端**，不是直接把消息推到用户的浏览器。

以一笔 12,800 日元的订单为例：

| 步骤 | 谁与谁通信 | 作用 |
| --- | --- | --- |
| 创建支付 | 商户后端 → 支付平台 | 用服务器保存的商品价格创建支付单，并绑定本地订单 |
| 用户付款 | 用户页面／支付 App → 支付平台 | 输入支付信息、完成验证，可能还要等待异步处理 |
| 结果通知 | 支付平台 → 商户 Webhook 接口 | 告诉商户某笔支付已经成功 |
| 更新页面 | 用户页面 → 商户订单接口 | 读取商户确认后的订单状态，展示付款结果 |

支付完成后的“返回商店”页面，只负责把用户带回来。用户可能没跳回来、回到页面前断网，甚至直接关闭支付 App。**不能把“用户访问了成功页”当成发货或开通权益的唯一依据。**

反过来，浏览器返回了，也可能早于 Webhook。此时页面显示“正在确认付款”是合理状态，而不是直接判定支付失败。

## 带来的好处，以及要付出的成本

### 收益在于减少等待和无效耦合

| 优势 | 实际意义 | 边界 |
| --- | --- | --- |
| 事件发生后主动通知 | 减少服务端不断查询支付状态的请求 | 网络、平台和商户处理都可能延迟，不是零延迟保证 |
| 不依赖用户停留在页面 | 用户关掉浏览器，后端仍有机会收到支付结果 | Webhook 接口和后续处理必须实际可用 |
| 支付与后续业务分工 | 支付成功后可分别触发订单、履约、通知 | 拆开后需要追踪每个环节的处理状态 |
| 复用普通 Web 技术 | 现有后端通常就能接入，不必先引入消息队列 | 对公网接口的安全、监控和运行维护仍要负责 |

这里的“解耦”不是双方完全没有联系，而是支付平台不需要了解商店怎么发货，商店也不必让用户页面一路等到所有工作完成。双方仍依赖事件格式、签名规则、接口版本和重试约定。

### 难点不是写一个 POST 接口

第一次实现一个能打印通知的接口，成本很低；把它接进已有项目，往往要调整以下几处：

- **学习成本：** 从“请求返回就结束”转向异步流程，需要理解处理中、重复通知、乱序和最终一致性。最终一致性指的是各系统可能暂时不同步，但会通过通知和核对逐步对齐。
- **代码改造：** 把原来放在浏览器返回页中的“改订单、发货”迁到服务端；补上订单与支付单的绑定、状态更新和去重记录。
- **数据库与副作用：** 收到两次成功通知，不能发两份货或充值两次。退款、部分退款、取消等也需要自己的业务规则。
- **运维成本：** 提供可访问的 HTTPS 地址，管理签名密钥，监控失败事件，处理接口升级、重放和超出自动重试窗口的漏单。

可以从一个接口、一张事件表和数据库事务开始，保留主动查单的补偿任务。流量或后续任务复杂后，再考虑可靠队列和独立工作进程。Webhook 并不要求先把项目拆成微服务。

## 支付代码示例：收到一次成功通知之后

下面使用 **Node.js 24、Express、Stripe SDK 和 SQLite**。选择这组工具，是为了把 HTTP 与数据库逻辑放在一个本地示例里。Java／Spring Boot 的处理顺序相同。

### 先让支付单与订单有可靠的对应关系

实际接入时，商品价格由后端确定，创建支付单后保存它与本地订单的绑定。以 Stripe PaymentIntent（支付意图）为例，核心调用如下；这是接入片段，需要真实测试账号和已有订单服务，不属于后面的离线模拟：

```javascript
const payment = await stripe.paymentIntents.create({
  amount: order.amount,       // 从服务端订单读取，不能相信浏览器传来的价格
  currency: order.currency,
  metadata: { order_id: order.id }
}, {
  idempotencyKey: `order:${order.id}:attempt:1`
});
await orderRepository.bindPayment(order.id, payment.id);
// 绑定成功后，才把 client_secret 交给该订单的付款页面。
```

这里的 `idempotencyKey` 用于避免 **同一次创建支付尝试** 因网络重试而重复创建支付单；后面接收通知时，还需要另一层去重。真实项目还要保存支付尝试编号，并在平台创建成功、数据库绑定失败时能继续恢复，不能只靠这段代码解决所有故障。

Stripe 的金额使用该币种规定的最小计价单位。本文采用日元 JPY，`12800` 表示 12,800 日元；换成美元 USD，同一个整数表示 128.00 美元，不能照搬金额单位。

### 用原始请求验签，在一个事务里更新订单

先建立一个独立目录。以下操作只启动本机服务，不会发起真实扣款：

```bash
mkdir webhook-demo
cd webhook-demo
npm init -y
npm install express@5.3.0 stripe@23.2.0
export STRIPE_WEBHOOK_SECRET='whsec_local_demo_only'
```

把下面代码保存为 `server.mjs`。示例预置一笔模拟订单：`order_001` 绑定 `pi_demo_001`，应付 12,800 日元。只处理测试模式的 `payment_intent.succeeded` 事件。

```javascript
import express from 'express';
import Stripe from 'stripe';
import { DatabaseSync } from 'node:sqlite';

const secret = process.env.STRIPE_WEBHOOK_SECRET;
if (!secret) throw new Error('Set STRIPE_WEBHOOK_SECRET');
// 此处只用 SDK 验签，不调用支付 API；占位 key 不能发起支付。
const stripe = new Stripe('sk_test_local_demo');
const app = express();
const db = new DatabaseSync(process.env.DB_PATH || 'demo.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    payment_id TEXT NOT NULL UNIQUE,
    amount INTEGER NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'PAID'))
  );
  CREATE TABLE IF NOT EXISTS received_events (
    event_id TEXT PRIMARY KEY,
    payment_id TEXT NOT NULL
  );
`);
// 模拟服务器在收银前保存的订单与支付单绑定；不代表实际付款。
db.prepare(`INSERT OR IGNORE INTO orders VALUES (?, ?, ?, ?, ?)`)
  .run('order_001', 'pi_demo_001', 12800, 'jpy', 'PENDING');

function applyPayment(event) {
  const payment = event.data.object;
  db.exec('BEGIN IMMEDIATE');
  try {
    const seen = db.prepare(
      'SELECT 1 FROM received_events WHERE event_id = ?'
    ).get(event.id);
    if (seen) {
      db.exec('COMMIT');
      return;
    }
    const order = db.prepare(
      'SELECT * FROM orders WHERE payment_id = ?'
    ).get(payment.id);
    if (!order || payment.status !== 'succeeded' ||
        payment.amount !== order.amount ||
        payment.amount_received !== order.amount ||
        payment.currency !== order.currency) {
      throw new Error('Unknown payment or mismatched payment details');
    }
    db.prepare(`UPDATE orders SET status = 'PAID'
      WHERE id = ? AND status = 'PENDING'`).run(order.id);
    db.prepare(`INSERT INTO received_events VALUES (?, ?)`)
      .run(event.id, payment.id);
    // 若需履约任务，应在此事务内写入唯一任务；不要在这里发邮件或调物流。
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// 必须在任何 app.use(express.json()) 之前注册，以保留原始字节。
app.post('/webhooks/stripe', express.raw({ type: 'application/json' }),
  (req, res) => {
    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body, req.headers['stripe-signature'], secret
      );
    } catch {
      return res.status(400).send('Invalid signature or payload');
    }
    if (event.livemode !== false) return res.sendStatus(400); // 本示例仅测试模式
    if (event.type !== 'payment_intent.succeeded') return res.sendStatus(204);
    try {
      applyPayment(event);
      return res.sendStatus(200); // 数据库提交成功后才确认收到
    } catch (error) {
      console.error('Payment event failed:', event.id, error.message);
      return res.sendStatus(500); // 配合告警、修复与平台重试
    }
  });

// 仅供本机演示；生产环境必须验证登录态和订单归属。
app.get('/orders/:id', (req, res) => {
  const order = db.prepare('SELECT status FROM orders WHERE id = ?')
    .get(req.params.id);
  res.set('Cache-Control', 'no-store');
  return order ? res.json(order) : res.sendStatus(404);
});
app.listen(3000, '127.0.0.1');
```

然后启动：

```bash
node server.mjs
```

这段代码有几个不能省略的设计理由。

**先验签，再信任内容。** 否则任何人都能伪造“订单付款成功”。Stripe SDK 使用原始请求字节、`Stripe-Signature` 和端点签名密钥验证请求；先经过 JSON 解析再重新序列化，可能导致验签失败。默认签名时间检查也依赖正确的服务器时钟。其他支付平台的签名算法、请求头和成功响应格式可能不同，应使用各自官方规则，不能直接照抄 Stripe 的做法。

**签名有效之后，还要核对业务。** 验签说明通知来自持有正确密钥的一方，不等于通知属于这笔订单。示例通过服务端保存的支付单 ID 查订单，再核对状态、金额和币种，而不是只看 `metadata` 中声称的订单编号。

**事件去重与订单更新一起提交。** 如果先记“事件已处理”，再改订单，中途崩溃就可能丢掉业务更新；反过来分两次提交，也会出现更新一半的问题。示例把两者放在同一事务里，失败一起回滚。

**事件 ID 与订单状态各守一层。** 同一事件重发，用事件表挡住；即使不同事件 ID 指向同一笔支付，订单也只允许从 `PENDING` 进入 `PAID`。这就是这里的幂等：重复执行，不会把一笔付款累计成两笔。

**快速确认，不等于什么都没保存就返回 200。** 本例只做很短的本地数据库事务，提交后才返回成功。正式系统也可以先可靠写入事件收件箱或持久化队列，再快速确认，交给工作进程处理；不能先回成功，再把事件放进进程内存里慢慢做。

示例遇到已验签但金额不符、找不到绑定订单或数据库异常时返回 `500`，给后续修复与重试留下机会。正式系统要同时告警、记录原因并建立人工处理入口，不能只靠平台一直重试。对不订阅的事件返回 `204`，表示已知晓但无需处理。

### 在本地模拟一次通知，再重复发送一次

在同一目录保存 `send-demo.mjs`：

```javascript
import Stripe from 'stripe';

const stripe = new Stripe('sk_test_local_demo');
const payload = JSON.stringify({
  id: 'evt_demo_001',
  object: 'event',
  livemode: false,
  type: 'payment_intent.succeeded',
  data: { object: {
    id: 'pi_demo_001', object: 'payment_intent', status: 'succeeded',
    amount: 12800, amount_received: 12800, currency: 'jpy'
  } }
});
// 仅在本机用模拟发送方签名；生产支付平台保管自己的签名密钥。
const signature = stripe.webhooks.generateTestHeaderString({
  payload, secret: process.env.STRIPE_WEBHOOK_SECRET
});
const response = await fetch('http://127.0.0.1:3000/webhooks/stripe', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Stripe-Signature': signature },
  body: payload
});
console.log(response.status, await response.text());
```

另开一个终端，使用相同的本地模拟密钥：

```bash
cd webhook-demo
export STRIPE_WEBHOOK_SECRET='whsec_local_demo_only'
curl http://127.0.0.1:3000/orders/order_001
# {"status":"PENDING"}
node send-demo.mjs
# 200 OK
curl http://127.0.0.1:3000/orders/order_001
# {"status":"PAID"}
node send-demo.mjs
# 200 OK；仍是同一笔 PAID，不会重复记账
```

这是 **用官方 SDK 生成测试签名的本机模拟**，验证接收逻辑，不代表已经完成真实支付平台的端到端联调。重新演示初始状态时，先停止服务，再删除演示用的 `demo.db` 后重启。

真正接入 Stripe 时，要用测试账号创建实际支付单，在支付平台配置事件订阅和 Webhook 地址，换用该端点的签名密钥；本地可以使用 [Stripe CLI 转发事件](https://docs.stripe.com/webhooks#test-webhook)，并使用 CLI 此次输出的签名密钥。不能把一个端点或转发会话的密钥用于另一个端点。

本文这份代码已在本地完成 14 项检查，覆盖有效通知、错误签名、请求体篡改、过期签名、金额与币种不符、未知支付单、重复通知、不同事件指向同一支付、迟到的失败事件，以及注入数据库故障后的事务回滚和重试、服务重启后去重仍然有效。**未调用真实支付 API，未进行真实扣款或线上支付联调。**

### 从“演示能跑”到“生产能用”还有什么

SQLite、固定订单和本机查询接口，目的是让例子容易复现。生产需要替换模拟订单，隔离测试与正式账号、密钥和事件，并对订单查询验证登录态及订单归属。支付页面使用支付平台的官方组件，不让商户直接收集银行卡敏感数据。

本例把订单更新为 `PAID`，没有实现发货、退款、取消或自动对账。发货和发邮件等任务不应夹在数据库事务里调用外部服务：更可靠的方式，是在改订单的同一事务里记录唯一履约任务，再由工作进程执行；工作进程和下游接口也要支持幂等。否则，“邮件已发出但记录没保存”仍可能造成重复发送。

实际系统还应定期主动查询长时间未确认的支付，核对漏单、退款及异常状态。支付成功也不等于已经发货，更不等于商户银行账户已完成资金结算。

## 用户最终能感受到什么

### 支付后关掉页面，订单仍能继续处理

用户在支付 App 完成付款后直接退出，商户不再依赖浏览器发出最后一个请求。Webhook 到达并处理成功后，订单仍会变成已付款；用户下次打开订单，就能看到结果。

用户通常看不到 Webhook 这个词，感受到的是：“不用一直守着页面，系统会接着处理。”

### 返回页面时，先看到“正在确认”，随后看到结果

假设支付平台已成功扣款，Webhook 还在途中。此时页面可以写：

> 正在确认支付结果，请勿重复付款。你可以稍后在订单中查看。

前端可以短时间查询 **商户自己的订单接口**，或者由商户通过 SSE／WebSocket 推送更新。这与商户后端不断向支付平台查每一笔订单，是两个不同位置的通信。

一个简化的页面逻辑是：

```javascript
async function waitForOrder(orderId, signal) {
  for (let i = 0; i < 10; i++) {
    const response = await fetch(`/orders/${encodeURIComponent(orderId)}`, {
      credentials: 'same-origin', cache: 'no-store', signal
    });
    if (!response.ok) throw new Error('暂时无法确认，请稍后查看订单');
    const order = await response.json();
    if (order.status === 'PAID') return '支付成功，订单处理中';
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  return '仍在确认，请勿重复付款，可稍后查看订单';
}
```

正式页面在离开时应取消请求，等待上限按产品要求设置。**查询超时只说明页面暂时没确认到结果，不能直接显示支付失败，更不能自动再扣一次。**

### 重复通知不会变成重复发货

支付平台可能因为第一次响应在网络中丢失，再发一次同样的通知。对用户而言，这不该表现为扣两次余额、收到两份商品或重复开通权益。

但要分清两件事：Webhook 的幂等处理防的是 **重复通知造成重复业务执行**；用户连续点两次支付导致重复创建支付请求，还要靠创建支付时的幂等键、按钮防重复及订单支付规则处理。

### 异步付款更自然，但速度不会凭空变快

有些付款方式需要较长时间确认。合理的页面会区分“付款处理中”“付款成功，等待发货”“已发货”，而不是让用户一直停在一个无法解释的加载动画里。

Webhook 帮助系统在获得结果后及时更新，不会加快银行本身的审核，也不保证通知永远不丢。支付平台通常提供有限期重试，投递可能重复、可能乱序；一次没收到事件，也不能直接认定用户没付款。因此需要重试、状态规则和主动对账共同完成闭环。

## 接入时真正改变的是什么

Webhook 让支付结果从“等待用户把消息带回来”，转向“由支付平台直接通知商户后端”。它能减少无效查询、让用户更自由地离开页面，也让支付与后续履约更容易分工。

这些收益取决于具体实现：验签确认来源，订单绑定与金额核对确认业务，数据库事务和幂等处理应对重复，再用监控与对账补上遗漏。把这些做好，用户看到的才是稳定的付款结果，而不是多了一个叫 Webhook 的接口。

## 参考资料

- [GitHub：About webhooks](https://docs.github.com/en/webhooks/about-webhooks)：Webhook 与轮询的区别及常见场景。
- [Stripe：接收 Webhook 事件](https://docs.stripe.com/webhooks)：原始请求体验签、重试、重复事件和事件顺序。
- [Stripe：验证 PaymentIntent 状态](https://docs.stripe.com/payments/payment-intents/verifying-status)：通过服务端通知决定后续履约时机。
- [Stripe：Checkout 履约](https://docs.stripe.com/checkout/fulfillment)：为什么不能只依赖用户到达返回页面。
