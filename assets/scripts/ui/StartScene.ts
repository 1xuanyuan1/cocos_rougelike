import { _decorator, Component, Node, Label, UITransform, Color, Size, Vec3 } from 'cc';

const { ccclass } = _decorator;

@ccclass('StartScene')
export class StartScene extends Component {

    start() {
        console.log('===== StartScene 启动 =====');

        // 最简单的测试：只创建一个白色文字
        const node = new Node('TestLabel');
        node.parent = this.node;
        node.setPosition(new Vec3(0, 0, 0));

        const transform = node.addComponent(UITransform);
        transform.setContentSize(new Size(500, 100));

        const label = node.addComponent(Label);
        label.string = 'Hello 墨影江湖';
        label.fontSize = 60;
        label.lineHeight = 70;
        label.color = new Color(255, 255, 255, 255);

        console.log('===== TestLabel 创建完毕 =====');
    }
}
