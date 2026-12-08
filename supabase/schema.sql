-- APPFUN 激活码系统表结构
-- 在 Supabase SQL Editor 中执行本文件

-- 1. 激活码表：管理员录入的激活码
CREATE TABLE IF NOT EXISTS public.activation_codes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL UNIQUE,
  software_id integer NOT NULL,
  software_name text NOT NULL DEFAULT '',
  max_uses integer NOT NULL DEFAULT 1,
  used_count integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.activation_codes IS '软件激活码库';
COMMENT ON COLUMN public.activation_codes.max_uses IS '激活码最大可激活次数';
COMMENT ON COLUMN public.activation_codes.used_count IS '已被激活次数';

-- 2. 用户激活记录表
CREATE TABLE IF NOT EXISTS public.user_activations (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code_id bigint NOT NULL REFERENCES public.activation_codes(id) ON DELETE CASCADE,
  software_id integer NOT NULL,
  software_name text NOT NULL DEFAULT '',
  activated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, code_id)
);

COMMENT ON TABLE public.user_activations IS '用户软件激活记录';

-- 3. 索引
CREATE INDEX IF NOT EXISTS idx_user_activations_user ON public.user_activations(user_id);
CREATE INDEX IF NOT EXISTS idx_activation_codes_code ON public.activation_codes(code);

-- 4. 启用 RLS
ALTER TABLE public.activation_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activations ENABLE ROW LEVEL SECURITY;

-- 5. RLS 策略
-- 激活码：只允许读取（用于验证），不允许客户端直接写入
DROP POLICY IF EXISTS "Anyone can read active codes" ON public.activation_codes;
CREATE POLICY "Anyone can read active codes"
  ON public.activation_codes FOR SELECT
  USING (is_active = true);

-- 用户激活记录：用户只能读写自己的记录
DROP POLICY IF EXISTS "Users can view own activations" ON public.user_activations;
CREATE POLICY "Users can view own activations"
  ON public.user_activations FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own activations" ON public.user_activations;
CREATE POLICY "Users can insert own activations"
  ON public.user_activations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own activations" ON public.user_activations;
CREATE POLICY "Users can delete own activations"
  ON public.user_activations FOR DELETE
  USING (auth.uid() = user_id);

-- 6. 激活函数：原子校验并激活（防止并发超额使用）
CREATE OR REPLACE FUNCTION public.redeem_activation_code(p_code text, p_software_id integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code public.activation_codes%ROWTYPE;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', '请先登录');
  END IF;

  SELECT * INTO v_code FROM public.activation_codes
  WHERE code = upper(trim(p_code)) AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', '激活码不存在或已停用');
  END IF;

  IF v_code.expires_at IS NOT NULL AND v_code.expires_at < now() THEN
    RETURN jsonb_build_object('success', false, 'message', '激活码已过期');
  END IF;

  IF v_code.software_id <> p_software_id THEN
    RETURN jsonb_build_object('success', false, 'message', '激活码与所选软件不匹配');
  END IF;

  IF v_code.used_count >= v_code.max_uses THEN
    RETURN jsonb_build_object('success', false, 'message', '激活码已被使用完毕');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_activations
    WHERE user_id = auth.uid() AND code_id = v_code.id
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', '你已激活过该软件');
  END IF;

  UPDATE public.activation_codes
  SET used_count = used_count + 1
  WHERE id = v_code.id;

  INSERT INTO public.user_activations (user_id, code_id, software_id, software_name)
  VALUES (auth.uid(), v_code.id, v_code.software_id, v_code.software_name);

  v_result := jsonb_build_object(
    'success', true,
    'message', '激活成功',
    'software_id', v_code.software_id,
    'software_name', v_code.software_name
  );
  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text, integer) TO authenticated;
