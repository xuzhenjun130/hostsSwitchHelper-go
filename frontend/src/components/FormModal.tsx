import React, { useEffect } from 'react';
import { Modal, Form, Input } from 'antd';

interface Values {
  name: string;
  ip: string;
}

interface FormModalProps {
  visible: boolean;
  onCreate: (values: Values, type: string) => void;
  onNo: () => void;
  checkName: (name: string, type: string) => boolean;
  type: string;
  editValue?: Values;
}

const FormModal: React.FC<FormModalProps> = ({
  visible,
  onCreate,
  onNo,
  checkName,
  type,
  editValue,
}) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (visible) {
      form.setFieldsValue({
        name: type === '添加' ? '' : editValue?.name,
        ip: type === '添加' ? '' : editValue?.ip,
      });
    }
  }, [visible, type, editValue, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      onCreate(values, type);
      form.resetFields();
    } catch (error) {
      console.error('Validation failed:', error);
    }
  };

  return (
    <Modal
      title={type}
      open={visible}
      onOk={handleOk}
      onCancel={onNo}
      width={400}
      okText="确定"
      cancelText="取消"
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="name"
          label="名称"
          tooltip="最长为 24 位"
          rules={[
            { required: true, message: '请输入名称' },
            { max: 24, message: '名称最长24位' },
            {
              validator: (_, value) => {
                if (value && checkName(value, type)) {
                  return Promise.reject(new Error(value + '已经存在，请更换一个'));
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <Input placeholder="请输入名称" />
        </Form.Item>
        <Form.Item
          name="ip"
          label="ip/url"
          tooltip="如果填写url，将每隔30分钟更新一次"
        >
          <Input placeholder="ip或者url" />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default FormModal;
