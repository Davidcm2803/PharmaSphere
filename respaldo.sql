--
-- PostgreSQL database dump
--

\restrict GvqM9DJMDRGboBIIGFtlsYfOp9MAznghZPXlbr3U5q8bnEx0hSwjjxNosVdiySh

-- Dumped from database version 16.14
-- Dumped by pg_dump version 16.14

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


ALTER TABLE public.alembic_version OWNER TO pharma_user;

--
-- Name: caso_escalado; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.caso_escalado (
    id_caso integer NOT NULL,
    id_usuario integer NOT NULL,
    nivel character varying(20) NOT NULL,
    motivo character varying(200) NOT NULL,
    mensaje_usuario text NOT NULL,
    estado character varying(20) NOT NULL,
    id_empleado_atiende integer,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_caso_estado CHECK (((estado)::text = ANY ((ARRAY['abierto'::character varying, 'atendido'::character varying, 'cerrado'::character varying])::text[]))),
    CONSTRAINT ck_caso_nivel CHECK (((nivel)::text = ANY ((ARRAY['moderado'::character varying, 'grave'::character varying, 'emergencia'::character varying])::text[])))
);


ALTER TABLE public.caso_escalado OWNER TO pharma_user;

--
-- Name: caso_escalado_id_caso_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.caso_escalado_id_caso_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.caso_escalado_id_caso_seq OWNER TO pharma_user;

--
-- Name: caso_escalado_id_caso_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.caso_escalado_id_caso_seq OWNED BY public.caso_escalado.id_caso;


--
-- Name: cliente; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.cliente (
    id_cliente integer NOT NULL,
    nombre character varying(150) NOT NULL,
    cedula character varying(50),
    telefono character varying(50),
    correo character varying(150),
    direccion character varying(255),
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cliente OWNER TO pharma_user;

--
-- Name: cliente_id_cliente_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.cliente_id_cliente_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cliente_id_cliente_seq OWNER TO pharma_user;

--
-- Name: cliente_id_cliente_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.cliente_id_cliente_seq OWNED BY public.cliente.id_cliente;


--
-- Name: compra; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.compra (
    id_compra integer NOT NULL,
    id_proveedor integer NOT NULL,
    id_sucursal integer NOT NULL,
    id_usuario integer,
    fecha timestamp without time zone DEFAULT now() NOT NULL,
    fecha_recepcion timestamp without time zone,
    estado character varying(20) DEFAULT 'pendiente'::character varying NOT NULL,
    total numeric(12,2) DEFAULT 0 NOT NULL,
    CONSTRAINT compra_estado_check CHECK (((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'recibida'::character varying, 'cancelada'::character varying])::text[]))),
    CONSTRAINT compra_total_check CHECK ((total >= (0)::numeric))
);


ALTER TABLE public.compra OWNER TO pharma_user;

--
-- Name: compra_id_compra_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.compra_id_compra_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.compra_id_compra_seq OWNER TO pharma_user;

--
-- Name: compra_id_compra_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.compra_id_compra_seq OWNED BY public.compra.id_compra;


--
-- Name: detallecompra; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.detallecompra (
    id_detallecompra integer NOT NULL,
    id_compra integer NOT NULL,
    id_producto integer NOT NULL,
    cantidad integer NOT NULL,
    costo_unitario numeric(10,2) NOT NULL,
    CONSTRAINT detallecompra_cantidad_check CHECK ((cantidad > 0)),
    CONSTRAINT detallecompra_costo_unitario_check CHECK ((costo_unitario >= (0)::numeric))
);


ALTER TABLE public.detallecompra OWNER TO pharma_user;

--
-- Name: detallecompra_id_detallecompra_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.detallecompra_id_detallecompra_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.detallecompra_id_detallecompra_seq OWNER TO pharma_user;

--
-- Name: detallecompra_id_detallecompra_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.detallecompra_id_detallecompra_seq OWNED BY public.detallecompra.id_detallecompra;


--
-- Name: detalleventa; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.detalleventa (
    id_detalleventa integer NOT NULL,
    id_venta integer NOT NULL,
    id_producto integer NOT NULL,
    cantidad integer NOT NULL,
    precio_unitario numeric(10,2) NOT NULL,
    CONSTRAINT detalleventa_cantidad_check CHECK ((cantidad > 0)),
    CONSTRAINT detalleventa_precio_unitario_check CHECK ((precio_unitario >= (0)::numeric))
);


ALTER TABLE public.detalleventa OWNER TO pharma_user;

--
-- Name: detalleventa_id_detalleventa_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.detalleventa_id_detalleventa_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.detalleventa_id_detalleventa_seq OWNER TO pharma_user;

--
-- Name: detalleventa_id_detalleventa_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.detalleventa_id_detalleventa_seq OWNED BY public.detalleventa.id_detalleventa;


--
-- Name: documento; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.documento (
    id_documento integer NOT NULL,
    titulo character varying(200) NOT NULL,
    tipo character varying(50),
    contenido text,
    ruta character varying(500),
    indexado boolean DEFAULT false NOT NULL,
    id_usuario integer,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    publico boolean DEFAULT false NOT NULL
);


ALTER TABLE public.documento OWNER TO pharma_user;

--
-- Name: documento_id_documento_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.documento_id_documento_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.documento_id_documento_seq OWNER TO pharma_user;

--
-- Name: documento_id_documento_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.documento_id_documento_seq OWNED BY public.documento.id_documento;


--
-- Name: empleado; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.empleado (
    id_empleado integer NOT NULL,
    nombre character varying(150) NOT NULL,
    puesto character varying(100),
    id_sucursal integer,
    activo boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.empleado OWNER TO pharma_user;

--
-- Name: empleado_id_empleado_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.empleado_id_empleado_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.empleado_id_empleado_seq OWNER TO pharma_user;

--
-- Name: empleado_id_empleado_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.empleado_id_empleado_seq OWNED BY public.empleado.id_empleado;


--
-- Name: inventario; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.inventario (
    id_inventario integer NOT NULL,
    id_producto integer NOT NULL,
    id_sucursal integer NOT NULL,
    cantidad integer DEFAULT 0 NOT NULL,
    stock_minimo integer DEFAULT 0 NOT NULL,
    CONSTRAINT inventario_cantidad_check CHECK ((cantidad >= 0)),
    CONSTRAINT inventario_stock_minimo_check CHECK ((stock_minimo >= 0))
);


ALTER TABLE public.inventario OWNER TO pharma_user;

--
-- Name: inventario_id_inventario_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.inventario_id_inventario_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.inventario_id_inventario_seq OWNER TO pharma_user;

--
-- Name: inventario_id_inventario_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.inventario_id_inventario_seq OWNED BY public.inventario.id_inventario;


--
-- Name: lote; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.lote (
    id_lote integer NOT NULL,
    id_producto integer NOT NULL,
    id_sucursal integer NOT NULL,
    id_compra integer,
    numero_lote character varying(100) NOT NULL,
    fecha_vencimiento date NOT NULL,
    cantidad integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    cantidad_inicial integer DEFAULT 0 NOT NULL,
    CONSTRAINT ck_lote_cantidad_inicial CHECK ((cantidad_inicial >= 0)),
    CONSTRAINT lote_cantidad_check CHECK ((cantidad >= 0))
);


ALTER TABLE public.lote OWNER TO pharma_user;

--
-- Name: lote_id_lote_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.lote_id_lote_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lote_id_lote_seq OWNER TO pharma_user;

--
-- Name: lote_id_lote_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.lote_id_lote_seq OWNED BY public.lote.id_lote;


--
-- Name: movimiento_inventario; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.movimiento_inventario (
    id_movimiento integer NOT NULL,
    id_producto integer NOT NULL,
    id_sucursal integer NOT NULL,
    id_lote integer,
    tipo character varying(30) NOT NULL,
    cantidad integer NOT NULL,
    motivo character varying(255),
    id_usuario integer,
    id_venta integer,
    id_compra integer,
    fecha timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT movimiento_inventario_cantidad_check CHECK ((cantidad <> 0)),
    CONSTRAINT movimiento_inventario_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['venta'::character varying, 'compra'::character varying, 'ajuste'::character varying, 'transferencia_entrada'::character varying, 'transferencia_salida'::character varying, 'vencimiento'::character varying])::text[])))
);


ALTER TABLE public.movimiento_inventario OWNER TO pharma_user;

--
-- Name: movimiento_inventario_id_movimiento_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.movimiento_inventario_id_movimiento_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.movimiento_inventario_id_movimiento_seq OWNER TO pharma_user;

--
-- Name: movimiento_inventario_id_movimiento_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.movimiento_inventario_id_movimiento_seq OWNED BY public.movimiento_inventario.id_movimiento;


--
-- Name: producto; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.producto (
    id_producto integer NOT NULL,
    nombre character varying(150) NOT NULL,
    descripcion character varying(500),
    categoria character varying(100),
    precio numeric(10,2) NOT NULL,
    costo numeric(10,2) DEFAULT 0 NOT NULL,
    requiere_receta boolean DEFAULT false NOT NULL,
    imagen_url character varying(500),
    activo boolean DEFAULT true NOT NULL,
    id_proveedor integer,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT producto_costo_check CHECK ((costo >= (0)::numeric)),
    CONSTRAINT producto_precio_check CHECK ((precio > (0)::numeric))
);


ALTER TABLE public.producto OWNER TO pharma_user;

--
-- Name: producto_id_producto_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.producto_id_producto_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.producto_id_producto_seq OWNER TO pharma_user;

--
-- Name: producto_id_producto_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.producto_id_producto_seq OWNED BY public.producto.id_producto;


--
-- Name: proveedor; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.proveedor (
    id_proveedor integer NOT NULL,
    nombre character varying(150) NOT NULL,
    contacto character varying(150),
    telefono character varying(50),
    correo character varying(150),
    activo boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.proveedor OWNER TO pharma_user;

--
-- Name: proveedor_id_proveedor_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.proveedor_id_proveedor_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.proveedor_id_proveedor_seq OWNER TO pharma_user;

--
-- Name: proveedor_id_proveedor_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.proveedor_id_proveedor_seq OWNED BY public.proveedor.id_proveedor;


--
-- Name: receta; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.receta (
    id_receta integer NOT NULL,
    id_cliente integer NOT NULL,
    medico character varying(150),
    id_producto integer NOT NULL,
    cantidad integer DEFAULT 1 NOT NULL,
    fecha date DEFAULT CURRENT_DATE NOT NULL,
    vigencia_hasta date,
    estado character varying(20) DEFAULT 'vigente'::character varying NOT NULL,
    archivo_url character varying(500),
    id_venta integer,
    archivo_privado character varying(100),
    archivo_mime character varying(30),
    motivo_rechazo character varying(300),
    cantidad_usada integer DEFAULT 0 NOT NULL,
    CONSTRAINT ck_receta_estado CHECK (((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'vigente'::character varying, 'usada'::character varying, 'vencida'::character varying, 'rechazada'::character varying])::text[]))),
    CONSTRAINT ck_receta_usada CHECK (((cantidad_usada >= 0) AND (cantidad_usada <= cantidad))),
    CONSTRAINT ck_receta_vigencia CHECK (((vigencia_hasta IS NULL) OR (vigencia_hasta >= fecha))),
    CONSTRAINT receta_cantidad_check CHECK ((cantidad > 0))
);


ALTER TABLE public.receta OWNER TO pharma_user;

--
-- Name: receta_id_receta_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.receta_id_receta_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.receta_id_receta_seq OWNER TO pharma_user;

--
-- Name: receta_id_receta_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.receta_id_receta_seq OWNED BY public.receta.id_receta;


--
-- Name: sucursal; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.sucursal (
    id_sucursal integer NOT NULL,
    nombre character varying(150) NOT NULL,
    direccion character varying(255),
    telefono character varying(50),
    activo boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.sucursal OWNER TO pharma_user;

--
-- Name: sucursal_id_sucursal_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.sucursal_id_sucursal_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.sucursal_id_sucursal_seq OWNER TO pharma_user;

--
-- Name: sucursal_id_sucursal_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.sucursal_id_sucursal_seq OWNED BY public.sucursal.id_sucursal;


--
-- Name: usuario; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.usuario (
    id_usuario integer NOT NULL,
    firebase_uid character varying(128),
    password_hash character varying(255),
    correo character varying(150) NOT NULL,
    nombre character varying(150),
    rol character varying(20) DEFAULT 'cliente'::character varying NOT NULL,
    id_cliente integer,
    id_empleado integer,
    activo boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_usuario_auth CHECK (((firebase_uid IS NOT NULL) OR (password_hash IS NOT NULL))),
    CONSTRAINT usuario_rol_check CHECK (((rol)::text = ANY ((ARRAY['admin'::character varying, 'empleado'::character varying, 'cliente'::character varying])::text[])))
);


ALTER TABLE public.usuario OWNER TO pharma_user;

--
-- Name: usuario_id_usuario_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.usuario_id_usuario_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.usuario_id_usuario_seq OWNER TO pharma_user;

--
-- Name: usuario_id_usuario_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.usuario_id_usuario_seq OWNED BY public.usuario.id_usuario;


--
-- Name: v_inventario_lotes; Type: VIEW; Schema: public; Owner: pharma_user
--

CREATE VIEW public.v_inventario_lotes AS
 SELECT i.id_inventario,
    i.id_producto,
    i.id_sucursal,
    i.cantidad AS cantidad_inventario,
    (COALESCE(sum(l.cantidad), (0)::bigint))::integer AS cantidad_lotes,
    (count(l.id_lote) FILTER (WHERE (l.cantidad > 0)))::integer AS lotes_con_stock,
    min(l.fecha_vencimiento) FILTER (WHERE (l.cantidad > 0)) AS proximo_vencimiento,
    (i.cantidad <> COALESCE(sum(l.cantidad), (0)::bigint)) AS descuadre
   FROM (public.inventario i
     LEFT JOIN public.lote l ON (((l.id_producto = i.id_producto) AND (l.id_sucursal = i.id_sucursal))))
  GROUP BY i.id_inventario, i.id_producto, i.id_sucursal, i.cantidad;


ALTER VIEW public.v_inventario_lotes OWNER TO pharma_user;

--
-- Name: venta; Type: TABLE; Schema: public; Owner: pharma_user
--

CREATE TABLE public.venta (
    id_venta integer NOT NULL,
    fecha timestamp without time zone DEFAULT now() NOT NULL,
    id_sucursal integer NOT NULL,
    id_empleado integer,
    id_cliente integer,
    total numeric(12,2) DEFAULT 0 NOT NULL,
    tipo character varying(20) DEFAULT 'mostrador'::character varying NOT NULL,
    estado character varying(20) DEFAULT 'pagada'::character varying NOT NULL,
    metodo_pago character varying(50),
    tarjeta_ultimos_4 character varying(4),
    CONSTRAINT venta_estado_check CHECK (((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'pagada'::character varying, 'retirada'::character varying, 'cancelada'::character varying])::text[]))),
    CONSTRAINT venta_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['online'::character varying, 'mostrador'::character varying])::text[]))),
    CONSTRAINT venta_total_check CHECK ((total >= (0)::numeric))
);


ALTER TABLE public.venta OWNER TO pharma_user;

--
-- Name: venta_id_venta_seq; Type: SEQUENCE; Schema: public; Owner: pharma_user
--

CREATE SEQUENCE public.venta_id_venta_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.venta_id_venta_seq OWNER TO pharma_user;

--
-- Name: venta_id_venta_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: pharma_user
--

ALTER SEQUENCE public.venta_id_venta_seq OWNED BY public.venta.id_venta;


--
-- Name: caso_escalado id_caso; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.caso_escalado ALTER COLUMN id_caso SET DEFAULT nextval('public.caso_escalado_id_caso_seq'::regclass);


--
-- Name: cliente id_cliente; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.cliente ALTER COLUMN id_cliente SET DEFAULT nextval('public.cliente_id_cliente_seq'::regclass);


--
-- Name: compra id_compra; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.compra ALTER COLUMN id_compra SET DEFAULT nextval('public.compra_id_compra_seq'::regclass);


--
-- Name: detallecompra id_detallecompra; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.detallecompra ALTER COLUMN id_detallecompra SET DEFAULT nextval('public.detallecompra_id_detallecompra_seq'::regclass);


--
-- Name: detalleventa id_detalleventa; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.detalleventa ALTER COLUMN id_detalleventa SET DEFAULT nextval('public.detalleventa_id_detalleventa_seq'::regclass);


--
-- Name: documento id_documento; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.documento ALTER COLUMN id_documento SET DEFAULT nextval('public.documento_id_documento_seq'::regclass);


--
-- Name: empleado id_empleado; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.empleado ALTER COLUMN id_empleado SET DEFAULT nextval('public.empleado_id_empleado_seq'::regclass);


--
-- Name: inventario id_inventario; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.inventario ALTER COLUMN id_inventario SET DEFAULT nextval('public.inventario_id_inventario_seq'::regclass);


--
-- Name: lote id_lote; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.lote ALTER COLUMN id_lote SET DEFAULT nextval('public.lote_id_lote_seq'::regclass);


--
-- Name: movimiento_inventario id_movimiento; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.movimiento_inventario ALTER COLUMN id_movimiento SET DEFAULT nextval('public.movimiento_inventario_id_movimiento_seq'::regclass);


--
-- Name: producto id_producto; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.producto ALTER COLUMN id_producto SET DEFAULT nextval('public.producto_id_producto_seq'::regclass);


--
-- Name: proveedor id_proveedor; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.proveedor ALTER COLUMN id_proveedor SET DEFAULT nextval('public.proveedor_id_proveedor_seq'::regclass);


--
-- Name: receta id_receta; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.receta ALTER COLUMN id_receta SET DEFAULT nextval('public.receta_id_receta_seq'::regclass);


--
-- Name: sucursal id_sucursal; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.sucursal ALTER COLUMN id_sucursal SET DEFAULT nextval('public.sucursal_id_sucursal_seq'::regclass);


--
-- Name: usuario id_usuario; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.usuario ALTER COLUMN id_usuario SET DEFAULT nextval('public.usuario_id_usuario_seq'::regclass);


--
-- Name: venta id_venta; Type: DEFAULT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.venta ALTER COLUMN id_venta SET DEFAULT nextval('public.venta_id_venta_seq'::regclass);


--
-- Data for Name: alembic_version; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.alembic_version (version_num) FROM stdin;
c9e3a5f17b28
\.


--
-- Data for Name: caso_escalado; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.caso_escalado (id_caso, id_usuario, nivel, motivo, mensaje_usuario, estado, id_empleado_atiende, created_at) FROM stdin;
1	7	moderado	Consulta sobre dolor de mano tras picadura de abeja	El usuario reporta dolor en la mano derecha tras una picadura de abeja y solicita ayuda. Se le ha indicado que debe consultar a un profesional de la salud y se ofrece escalar el caso a un encargado.	cerrado	\N	2026-11-16 21:43:29.896945
\.


--
-- Data for Name: cliente; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.cliente (id_cliente, nombre, cedula, telefono, correo, direccion, created_at) FROM stdin;
1	Jose Fernandez	1-1111-1111	8888-1111	jose.fernandez@mail.com	San Jose, Costa Rica	2026-09-24 06:50:08.535434
2	Laura Chinchilla	2-2222-2222	8888-2222	laura.chinchilla@mail.com	Heredia, Costa Rica	2026-09-24 06:50:08.535434
3	Pedro Solano	3-3333-3333	8888-3333	pedro.solano@mail.com	Cartago, Costa Rica	2026-09-24 06:50:08.535434
4	Jajanken 28	\N	+50664402488	davidcastillo2803@gmail.com	\N	2026-11-02 20:09:41.772214
5	Dav_cr28	\N	\N	davicito77728@gmail.com	\N	2026-11-03 00:39:59.456153
6	Web	\N	+50664402488	chepetripscr@gmail.com	\N	2026-11-03 00:40:58.379354
7	David	118810994	64402488	davidcm2803@gmail.com	200 metros norte de Riteve	2026-11-04 03:18:10.513417
8	string	\N	\N	test123@gmail.com	\N	2026-12-08 22:13:10.360304
\.


--
-- Data for Name: compra; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.compra (id_compra, id_proveedor, id_sucursal, id_usuario, fecha, fecha_recepcion, estado, total) FROM stdin;
1	1	1	1	2026-08-15 00:00:00	2026-08-18 00:00:00	recibida	400000.00
2	2	2	1	2026-08-20 00:00:00	2026-08-23 00:00:00	recibida	190000.00
3	3	3	1	2026-09-15 00:00:00	\N	pendiente	170000.00
\.


--
-- Data for Name: detallecompra; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.detallecompra (id_detallecompra, id_compra, id_producto, cantidad, costo_unitario) FROM stdin;
1	1	1	200	800.00
2	1	2	150	950.00
3	2	3	100	1900.00
4	3	7	100	1700.00
\.


--
-- Data for Name: detalleventa; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.detalleventa (id_detalleventa, id_venta, id_producto, cantidad, precio_unitario) FROM stdin;
1	1	1	2	1500.00
2	1	2	1	1800.00
3	2	3	1	3500.00
4	3	5	2	2800.00
5	4	7	1	3100.00
6	5	1	1	1500.00
7	6	1	9	1500.00
8	7	6	25	4200.00
9	8	21	15	10000.00
10	9	2	2	1800.00
11	9	4	2	2000.00
12	10	10	1	8000.00
22	20	6	1	4200.00
23	21	6	1	4200.00
\.


--
-- Data for Name: documento; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.documento (id_documento, titulo, tipo, contenido, ruta, indexado, id_usuario, created_at, publico) FROM stdin;
1	Manual de dispensacion de medicamentos con receta	manual	Todo medicamento marcado como requiere_receta debe verificarse contra una receta vigente antes de completar la venta. La receta cambia a estado usada una vez aplicada.	\N	f	1	2026-09-24 06:50:08.579635	f
2	Politica de devoluciones	politica	Los medicamentos no se aceptan de vuelta una vez entregados, salvo error de despacho comprobado dentro de las 24 horas siguientes a la compra.	\N	f	1	2026-09-24 06:50:08.579635	f
3	Ficha tecnica - Amoxicilina 500mg	ficha	Antibiotico de amplio espectro. Contraindicado en personas alergicas a la penicilina. Conservar a temperatura ambiente, protegido de la humedad.	\N	f	1	2026-09-24 06:50:08.579635	f
4	Ficha ibuprofeno	ficha	# Ficha informativa: Ibuprofeno\r\n\r\nFicha de ejemplo con fines informativos. No sustituye la indicación de un médico o farmacéutico.\r\n\r\n## Para qué se usa\r\n\r\nAntiinflamatorio no esteroideo (AINE). Se usa para dolor, inflamación y fiebre.\r\n\r\n## Advertencias\r\n\r\n- Tomarlo con alimentos para reducir la irritación del estómago.\r\n- No usar con úlcera gástrica, enfermedad renal grave ni alergia a los AINE.\r\n- No usar en el tercer trimestre del embarazo.\r\n- Consultar al médico si se toman anticoagulantes, otros antiinflamatorios o medicamentos para la presión.\r\n- No usar por más tiempo del indicado sin consultar.\r\n\r\n## Venta\r\n\r\nSegún la presentación y concentración, puede requerir receta. Verificar el campo "requiere receta" del producto.	ficha_ibuprofeno.md	t	\N	2026-10-15 18:08:33.35603	f
5	Ficha paracetamol	ficha	# Ficha informativa: Paracetamol\r\n\r\nFicha de ejemplo con fines informativos. No sustituye la indicación de un médico o farmacéutico.\r\n\r\n## Para qué se usa\r\n\r\nAnalgésico y antipirético. Se usa para aliviar dolor leve a moderado (dolor de cabeza, dental o muscular) y para bajar la fiebre.\r\n\r\n## Advertencias\r\n\r\n- Respetar siempre la dosis indicada en el empaque o por el profesional de salud. Exceder la dosis diaria puede dañar el hígado.\r\n- No combinar con otros productos que también contengan paracetamol, como algunos remedios para la gripe.\r\n- Consultar antes de usarlo si hay enfermedad del hígado o consumo habitual de alcohol.\r\n- Consultar al médico si la fiebre dura más de tres días o el dolor no mejora.\r\n\r\n## Venta\r\n\r\nSe vende sin receta. Guardar a temperatura ambiente y fuera del alcance de los niños.	ficha_paracetamol.md	t	\N	2026-10-15 18:08:38.586808	f
6	Manual recepcion proveedores	manual	# Procedimiento de recepción de mercadería de proveedores\r\n\r\nEste manual describe cómo recibir productos de un proveedor en cualquier sucursal.\r\n\r\n## Pasos\r\n\r\n1. Verifica que la entrega corresponda a una orden de compra en estado pendiente.\r\n2. Revisa que los empaques estén cerrados, limpios y sin golpes ni humedad.\r\n3. Compara las cantidades recibidas con la factura y con la orden de compra.\r\n4. Revisa el número de lote y la fecha de vencimiento de cada producto. No se aceptan lotes con menos de seis meses de vigencia sin autorización del administrador.\r\n5. Los productos que requieren refrigeración deben llegar en cadena de frío. Si llegan a temperatura ambiente, se rechazan.\r\n6. Registra la recepción en el sistema: la compra pasa a estado "recibida", se crean los lotes y se suma el stock a la sucursal.\r\n7. Guarda una copia de la factura firmada.\r\n\r\n## Diferencias\r\n\r\nSi hay faltantes, productos dañados o lotes próximos a vencer, anótalo en la factura antes de firmar y avisa al administrador. No se registra en el sistema la cantidad que no se recibió físicamente.	manual_recepcion_proveedores.md	t	\N	2026-10-15 18:08:38.752695	f
7	Politica devoluciones	politica	# Política de devoluciones\r\n\r\nPor seguridad, los medicamentos entregados al cliente no se pueden devolver, salvo en estos casos:\r\n\r\n- Error de despacho: se entregó un producto distinto al pedido.\r\n- Producto defectuoso o dañado de fábrica.\r\n- Producto vencido entregado por error.\r\n\r\n## Condiciones\r\n\r\n- La solicitud debe hacerse dentro de las 48 horas posteriores a la compra.\r\n- El cliente debe presentar la factura o el comprobante de la compra.\r\n- El empaque debe estar cerrado y sin señales de uso, salvo que el defecto sea el motivo de la devolución.\r\n- Los productos refrigerados y los que requieren receta no admiten devolución, excepto por error de despacho.\r\n\r\n## Reembolso\r\n\r\nEl reembolso se hace por el mismo método de pago de la compra. En compras en línea, la sucursal de retiro valida el producto antes de aprobar el reembolso.	politica_devoluciones.md	t	\N	2026-10-15 18:08:39.010994	f
8	Guia ventas demo	guia	# Guía de análisis de ventas\r\n\r\n## Objetivo\r\n\r\nDescribir los indicadores utilizados para analizar\r\nel comportamiento comercial de PharmaSphere.\r\n\r\n## Indicadores principales\r\n\r\n### Ventas por día\r\n\r\nPermite observar la evolución de las operaciones\r\nregistradas durante un periodo determinado.\r\n\r\n### Productos más vendidos\r\n\r\nIdentifica los productos con mayor cantidad de\r\nunidades comercializadas.\r\n\r\n### Rendimiento por sucursal\r\n\r\nPermite comparar los resultados de las diferentes\r\nsucursales de la farmacia.\r\n\r\n### Historial de ventas\r\n\r\nEl historial permite analizar:\r\n\r\n- Cantidad de operaciones.\r\n- Ingresos registrados.\r\n- Productos comercializados.\r\n- Métodos de pago.\r\n- Distribución temporal de las ventas.\r\n\r\n## Estados de las ventas\r\n\r\nEl sistema utiliza los siguientes estados:\r\n\r\n- pendiente: operación pendiente de completar.\r\n- pagada: operación pagada.\r\n- retirada: pedido entregado o retirado.\r\n- cancelada: operación cancelada.\r\n\r\nLos reportes deben considerar los estados según\r\nlas reglas de negocio implementadas.\r\n\r\n## Uso de datos demo\r\n\r\nLos datos de demostración permiten observar tendencias\r\nhistóricas y comprobar el funcionamiento de las gráficas,\r\nlos reportes y las recomendaciones del Pharmacy Copilot.\r\n\r\nLos datos no representan operaciones comerciales reales.	guia_ventas_demo.md	t	\N	2026-11-27 23:09:34.51732	f
9	Manual dispensa demo	manual	# Manual de dispensación farmacéutica\r\n\r\n## Objetivo\r\n\r\nEstablecer un procedimiento general de demostración para la\r\ndispensación y validación de productos farmacéuticos en PharmaSphere.\r\n\r\n## Validación de recetas\r\n\r\nLos productos que tengan el atributo requiere_receta activado\r\ndeben contar con una receta vigente antes de completar la venta.\r\n\r\nEl personal autorizado debe verificar:\r\n\r\n- Identificación del cliente.\r\n- Identificación del producto.\r\n- Vigencia de la receta.\r\n- Cantidad autorizada.\r\n- Estado de la receta en el sistema.\r\n\r\nUna receta utilizada debe actualizarse al estado correspondiente\r\npara evitar que se aplique nuevamente.\r\n\r\n## Registro de ventas\r\n\r\nToda dispensación debe quedar asociada a una venta registrada\r\nen el sistema.\r\n\r\nLa venta debe conservar:\r\n\r\n- Fecha y hora.\r\n- Sucursal.\r\n- Empleado responsable, cuando corresponda.\r\n- Cliente asociado.\r\n- Productos y cantidades.\r\n- Total de la operación.\r\n\r\n## Consideraciones\r\n\r\nEste documento es material de demostración del sistema.\r\nNo sustituye los protocolos profesionales ni la normativa\r\nfarmacéutica aplicable.	manual_dispensa_demo.md	t	\N	2026-11-27 23:09:45.992399	f
10	Politica vencimientos demo	politica	# Política de control de vencimientos\r\n\r\n## Objetivo\r\n\r\nDefinir los criterios de seguimiento de lotes y productos\r\npróximos a vencer dentro de PharmaSphere.\r\n\r\n## Clasificación de lotes\r\n\r\nPara efectos de demostración se utilizan tres categorías:\r\n\r\n### Lotes vencidos\r\n\r\nSon aquellos cuya fecha de vencimiento es anterior\r\na la fecha actual.\r\n\r\nDeben identificarse mediante las alertas de inventario\r\ny separarse del stock disponible para dispensación.\r\n\r\n### Lotes próximos a vencer\r\n\r\nSon aquellos cuya fecha de vencimiento se encuentra\r\ndentro de los próximos 30 días.\r\n\r\nDeben aparecer en los reportes de alertas y requieren\r\nseguimiento por parte del personal responsable.\r\n\r\n### Lotes vigentes\r\n\r\nSon aquellos cuya fecha de vencimiento se encuentra\r\nfuera del periodo de alerta.\r\n\r\n## Método FEFO\r\n\r\nEl sistema utiliza el criterio FEFO (First Expired,\r\nFirst Out) como referencia para priorizar los lotes\r\ncon vencimiento más próximo.\r\n\r\n## Seguimiento\r\n\r\nEl personal debe revisar periódicamente:\r\n\r\n- Fecha de vencimiento.\r\n- Número de lote.\r\n- Producto asociado.\r\n- Sucursal.\r\n- Cantidad registrada.\r\n\r\n## Consideraciones\r\n\r\nLos medicamentos vencidos no deben dispensarse.\r\nEste documento constituye información de demostración\r\ny no sustituye los procedimientos oficiales de la farmacia.	politica_vencimientos_demo.md	t	\N	2026-11-27 23:09:46.165904	f
\.


--
-- Data for Name: empleado; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.empleado (id_empleado, nombre, puesto, id_sucursal, activo, created_at) FROM stdin;
1	Maria Rodriguez	Farmaceutica	1	t	2026-09-24 06:50:08.531257
2	Carlos Jimenez	Cajero	1	t	2026-09-24 06:50:08.531257
4	Luis Mora	Cajero	3	t	2026-09-24 06:50:08.531257
3	Ana Vargas	Farmaceutica	3	t	2026-09-24 06:50:08.531257
5	test	\N	1	t	2026-11-10 00:19:56.376224
6	asdasdas	\N	1	f	2026-11-10 22:25:10.980823
\.


--
-- Data for Name: inventario; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.inventario (id_inventario, id_producto, id_sucursal, cantidad, stock_minimo) FROM stdin;
6	5	2	60	15
9	7	3	35	10
10	8	3	50	15
1	1	1	99	30
12	3	2	40	39
13	8	2	5	0
14	3	1	1	5
4	4	1	78	20
2	2	1	98	20
22	10	3	29	30
19	21	1	0	9
21	21	2	0	9
5	1	2	121	30
8	1	3	160	30
11	10	1	10	10
7	6	2	18	10
\.


--
-- Data for Name: lote; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.lote (id_lote, id_producto, id_sucursal, id_compra, numero_lote, fecha_vencimiento, cantidad, created_at, cantidad_inicial) FROM stdin;
33	6	2	\N	test	2028-11-17	18	2026-11-16 23:51:23.271036	20
3	3	1	2	LOT-AMOX-001	2026-10-15	0	2026-09-24 06:50:08.558078	0
1	1	1	1	LOT-PARA-001	2027-06-30	99	2026-09-24 06:50:08.558078	150
4	1	2	\N	LOT-PARA-002	2027-01-31	81	2026-09-24 06:50:08.558078	90
23	1	3	\N	REG-1-3	2027-02-14	120	2026-11-16 23:04:27.079208	120
2	2	1	1	LOT-IBU-001	2027-05-31	98	2026-09-24 06:50:08.558078	100
24	3	1	\N	REG-3-1	2027-04-07	1	2026-11-16 23:04:27.079208	1
25	3	2	\N	REG-3-2	2027-04-18	40	2026-11-16 23:04:27.079208	40
26	4	1	\N	REG-4-1	2027-05-14	78	2026-11-16 23:04:27.079208	78
27	5	2	\N	REG-5-2	2027-07-01	60	2026-11-16 23:04:27.079208	60
28	8	2	\N	REG-8-2	2027-10-20	5	2026-11-16 23:04:27.079208	5
29	8	3	\N	REG-8-3	2027-10-31	50	2026-11-16 23:04:27.079208	50
6	7	3	\N	LOT-METF-001	2027-08-20	35	2026-09-24 06:50:08.558078	35
5	6	2	\N	LOT-LOSA-001	2026-10-05	0	2026-09-24 06:50:08.558078	25
34	2	1	\N	test	2027-12-17	0	2026-11-17 00:08:03.333597	5
35	10	3	\N	par-1	2028-10-26	29	2026-11-17 00:09:39.897893	29
30	10	1	\N	REG-10-1	2026-12-07	0	2026-11-16 23:04:27.079208	30
31	21	1	\N	REG-21-1	2027-01-03	0	2026-11-16 23:04:27.079208	11
32	21	2	\N	REG-21-2	2027-01-14	0	2026-11-16 23:04:27.079208	6
36	1	2	\N	500-Para	2027-06-28	40	2026-11-17 00:23:17.712218	40
37	1	3	\N	500-Para	2027-06-28	40	2026-11-17 00:23:58.74088	40
38	10	1	\N	test1	2026-11-28	10	2026-11-17 00:43:41.781348	11
\.


--
-- Data for Name: movimiento_inventario; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.movimiento_inventario (id_movimiento, id_producto, id_sucursal, id_lote, tipo, cantidad, motivo, id_usuario, id_venta, id_compra, fecha) FROM stdin;
1	1	1	1	compra	200	Recepcion de compra inicial	1	\N	1	2026-09-24 06:50:08.575148
2	1	1	1	venta	-2	\N	2	1	\N	2026-09-24 06:50:08.575148
3	2	1	2	venta	-1	\N	2	1	\N	2026-09-24 06:50:08.575148
4	3	1	3	venta	-1	\N	2	2	\N	2026-09-24 06:50:08.575148
5	1	3	\N	transferencia_salida	-20	Transferencia entre sucursales → Farmacia Central	4	\N	\N	2026-10-14 03:00:45.220436
6	1	1	\N	transferencia_entrada	20	Transferencia entre sucursales ← Farmacia Sur	4	\N	\N	2026-10-14 03:00:45.220436
7	1	1	\N	transferencia_salida	-70	Transferencia entre sucursales → Farmacia Sur	4	\N	\N	2026-10-14 03:01:12.094551
8	1	3	\N	transferencia_entrada	70	Transferencia entre sucursales ← Farmacia Central	4	\N	\N	2026-10-14 03:01:12.094551
9	1	1	\N	venta	-1	Venta online #5	5	5	\N	2026-11-02 20:10:25.673047
10	1	2	\N	venta	-9	Venta online #6	7	6	\N	2026-11-03 00:46:06.713096
11	6	2	\N	venta	-25	Venta mostrador #7	4	7	\N	2026-11-04 03:19:01.709409
12	6	2	\N	ajuste	10	baja cantidad	4	\N	\N	2026-11-04 03:21:50.845771
13	3	2	\N	ajuste	40	Alta de producto en sucursal	4	\N	\N	2026-11-04 03:32:02.244619
14	8	2	\N	ajuste	5	Alta de producto en sucursal	4	\N	\N	2026-11-04 03:32:14.416726
15	3	1	\N	ajuste	-40	adsads	4	\N	\N	2026-11-04 03:34:28.467429
16	3	1	3	ajuste	-40	Baja de producto en sucursal (lote dado de baja)	4	\N	\N	2026-11-04 03:37:48.59228
17	3	1	\N	ajuste	1	lmao	4	\N	\N	2026-11-04 03:38:36.293009
24	21	1	\N	ajuste	10	nuevo producto	4	\N	\N	2026-11-09 23:12:00.457309
25	21	1	\N	transferencia_salida	-1	Transferencia entre sucursales → Farmacia Norte	4	\N	\N	2026-11-09 23:12:16.943633
26	21	2	\N	transferencia_entrada	1	Transferencia entre sucursales ← Farmacia Central	4	\N	\N	2026-11-09 23:12:16.943633
27	21	1	\N	transferencia_salida	-1	Transferencia entre sucursales → Farmacia Norte	4	\N	\N	2026-11-09 23:12:28.24563
28	21	2	\N	transferencia_entrada	1	Transferencia entre sucursales ← Farmacia Central	4	\N	\N	2026-11-09 23:12:28.24563
29	21	2	\N	transferencia_salida	-2	Transferencia entre sucursales → Farmacia Central	4	\N	\N	2026-11-09 23:29:21.441858
30	21	1	\N	transferencia_entrada	2	Transferencia entre sucursales ← Farmacia Norte	4	\N	\N	2026-11-09 23:29:21.441858
31	21	1	\N	transferencia_salida	-6	Transferencia entre sucursales → Farmacia Norte	4	\N	\N	2026-11-09 23:35:45.328222
32	21	2	\N	transferencia_entrada	6	Transferencia entre sucursales ← Farmacia Central	4	\N	\N	2026-11-09 23:35:45.328222
33	21	2	\N	ajuste	15	baja cantidad	4	\N	\N	2026-11-09 23:39:18.971584
34	21	2	\N	venta	-15	Venta online #8	7	8	\N	2026-11-09 23:40:01.671954
35	21	1	\N	ajuste	7	baja cantidad	4	\N	\N	2026-11-10 04:46:46.49241
36	2	1	\N	venta	-2	Venta online #9	7	9	\N	2026-11-11 03:06:08.652115
37	4	1	\N	venta	-2	Venta online #9	7	9	\N	2026-11-11 03:06:08.652115
38	6	2	5	vencimiento	-10	Baja de lote LOT-LOSA-001: Producto vencido	4	\N	\N	2026-11-16 23:50:11.328154
39	6	2	33	ajuste	20	Ingreso de lote	4	\N	\N	2026-11-16 23:51:23.271036
40	2	1	34	ajuste	5	Ingreso de lote	4	\N	\N	2026-11-17 00:08:03.333597
41	2	1	34	ajuste	-5	Baja de lote test: test	4	\N	\N	2026-11-17 00:08:34.972097
42	10	3	35	ajuste	29	Alta de producto en sucursal	4	\N	\N	2026-11-17 00:09:39.897893
43	10	1	30	ajuste	-30	Baja de lote REG-10-1: test	4	\N	\N	2026-11-17 00:10:47.666864
44	21	1	31	ajuste	-11	Baja de lote REG-21-1: ya no se usa	4	\N	\N	2026-11-17 00:10:58.179622
45	21	2	32	ajuste	-6	Baja de lote REG-21-2: ya no se usa	4	\N	\N	2026-11-17 00:11:03.540591
46	1	2	36	ajuste	40	Ingreso por Copilot [5532a7093141]	4	\N	\N	2026-11-17 00:23:17.712218
47	1	3	37	ajuste	40	Ingreso por Copilot [f540d782f9fd]	4	\N	\N	2026-11-17 00:23:58.74088
48	10	1	38	ajuste	11	Ingreso de lote	4	\N	\N	2026-11-17 00:43:41.781348
49	10	1	38	venta	-1	Venta (FEFO)	4	10	\N	2026-11-17 00:58:03.624417
50	6	2	33	venta	-1	Venta (FEFO)	7	20	\N	2026-12-08 22:34:46.967057
51	6	2	33	venta	-1	Venta (FEFO)	7	21	\N	2026-12-08 22:49:04.886683
\.


--
-- Data for Name: producto; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.producto (id_producto, nombre, descripcion, categoria, precio, costo, requiere_receta, imagen_url, activo, id_proveedor, created_at, updated_at) FROM stdin;
9	12132	\N	\N	50.00	0.00	f	\N	f	\N	2026-10-01 09:26:06.394118	2026-10-01 09:26:10.357765
7	Metformina 850mg	Antidiabetico oral	Endocrino	3100.00	1700.00	t	\N	f	3	2026-09-24 06:50:08.526764	2026-10-01 16:47:36.206141
8	Vitamina C 1000mg	Suplemento vitaminico	Suplementos	2500.00	1200.00	f	https://biodac.cl/wp-content/uploads/2024/12/vitamina-c.png	t	1	2026-09-24 06:50:08.526764	2026-10-06 23:09:18.840437
1	Paracetamol 500mg	Analgesico y antipiretico	Analgesicos	1500.00	800.00	f	/static/productos/7a51d0b0a0124f4584d187f326331318.png	t	1	2026-09-24 06:50:08.526764	2026-11-03 00:02:23.975883
5	Omeprazol 20mg	Inhibidor de bomba de protones	Gastrointestinal	2800.00	1500.00	f	/static/productos/252f3d057f634098984231127691fee3.png	t	3	2026-09-24 06:50:08.526764	2026-11-03 00:07:47.007017
2	Ibuprofeno 400mg	Antiinflamatorio no esteroideo	Analgesicos	1800.00	950.00	f	/static/productos/4defe3e601e0406cb24ab2b989494fe8.png	t	1	2026-09-24 06:50:08.526764	2026-11-03 00:10:14.803733
4	Loratadina 10mg	Antihistaminico	Alergias	2000.00	1050.00	f	/static/productos/ff559de3bda24d43b41d1641d2f6ee66.png	t	2	2026-09-24 06:50:08.526764	2026-11-03 00:12:38.491138
6	Losartan 50mg	Antihipertensivo	Cardiovascular	4200.00	2300.00	t	/static/productos/58be22e441cf432d9930bc4ffce44d7c.png	t	3	2026-09-24 06:50:08.526764	2026-11-03 00:15:21.949124
10	Jarabe Tegretol 2% suspensión oral - 100 ml	UN TEST	Analgesicos	8000.00	7000.00	t	/static/productos/2db47f2b5e6a496784d8841276563169.png	t	\N	2026-10-01 16:43:19.160132	2026-11-03 00:17:05.559669
21	messi	messi es un cantante	Alergias	10000.00	2000.00	f	https://encrypted-tbn0.gstatic.com/licensed-image?q=tbn:ANd9GcRZc6Z3bj1PF9jciVWBOi0fGIETjO8kugbwNtnGiRkrLhv32mrqDjgPMlltTQl5CC4pkCrJuHnJ12XSjis	f	1	2026-11-09 23:11:27.384951	2026-11-10 20:59:44.219801
3	Amoxicilina 500mg	Antibiotico de amplio espectro	Antibioticos	3500.00	1900.00	t	/static/productos/4cc8e821be4e4341be9608968f84b0cd.png	f	2	2026-09-24 06:50:08.526764	2026-11-10 21:06:02.327204
\.


--
-- Data for Name: proveedor; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.proveedor (id_proveedor, nombre, contacto, telefono, correo, activo, created_at) FROM stdin;
1	Farmindustria S.A.	Ventas Farmindustria	2233-1000	ventas@farmindustria.com	t	2026-09-24 06:50:08.523602
2	Laboratorios Bayer CR	Contacto Bayer	2233-2000	contacto@bayer.co.cr	t	2026-09-24 06:50:08.523602
3	Distribuidora Medica CR	Info DistMedica	2233-3000	info@distmedica.com	t	2026-09-24 06:50:08.523602
\.


--
-- Data for Name: receta; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.receta (id_receta, id_cliente, medico, id_producto, cantidad, fecha, vigencia_hasta, estado, archivo_url, id_venta, archivo_privado, archivo_mime, motivo_rechazo, cantidad_usada) FROM stdin;
2	2	Dra. Silvia Castro	6	1	2026-09-08	2026-12-08	vigente	\N	\N	\N	\N	\N	0
1	1	Dr. Roberto Alvarado	3	1	2026-08-28	2026-11-28	usada	\N	2	\N	\N	\N	1
3	3	Dr. Manuel Rojas	7	1	2026-09-11	2026-12-11	usada	\N	4	\N	\N	\N	1
4	7	dsadsda	6	25	2026-11-03	\N	usada	\N	7	\N	\N	\N	25
5	7	dsadsda	10	1	2026-11-16	2026-11-17	usada	\N	10	\N	\N	\N	1
7	6	\N	10	2	2026-12-08	\N	pendiente	\N	\N	0eb8caf93d8240e0b0bbf33e5bd325b4.png	image/png	\N	0
6	6	\N	6	2	2026-12-08	2026-12-18	usada	\N	21	6f4e224d2d1e4a7cae35925e4ab7be9e.png	image/png	\N	2
\.


--
-- Data for Name: sucursal; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.sucursal (id_sucursal, nombre, direccion, telefono, activo, created_at) FROM stdin;
1	Farmacia Central	Av. Central 123, San Jose	2222-1111	t	2026-09-24 06:50:08.519886
2	Farmacia Norte	Barrio Norte 45, Heredia	2222-2222	t	2026-09-24 06:50:08.519886
3	Farmacia Sur	Calle Sur 78, Cartago	2222-3333	t	2026-09-24 06:50:08.519886
\.


--
-- Data for Name: usuario; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.usuario (id_usuario, firebase_uid, password_hash, correo, nombre, rol, id_cliente, id_empleado, activo, created_at) FROM stdin;
2	\N	$2b$12$3X8wfv6cJB/zl4P2mtHNLuF9RhTnQLHCWlaKQa6EYT5l6o8TkzKYy	maria.rodriguez@pharmasphere.com	Maria Rodriguez	empleado	\N	1	t	2026-09-24 06:50:08.542295
3	\N	$2b$12$3X8wfv6cJB/zl4P2mtHNLuF9RhTnQLHCWlaKQa6EYT5l6o8TkzKYy	carlos.jimenez@pharmasphere.com	Carlos Jimenez	empleado	\N	2	t	2026-09-24 06:50:08.542295
4	3H16kOYhsmYLbqVDT8w4YvhGFPj1	$2b$12$IRsPoIxhN5zFgx.xAgl6/OEYiVY9OenkZEnugj.lCIYWhijr5/kpW	davidcm2803@gmail.com	David Castillo Mora	admin	\N	\N	t	2026-09-30 22:55:26.380895
1	\N	$2b$12$l/biDLWa8PdrMr5A5BSJ4OYdqHT8lreeDHAY2QS1iScjeNMTZuPtK	admin@pharmasphere.com	Administrador	admin	\N	\N	t	2026-09-24 06:50:08.538786
5	nEvez8EMxefxSFZzuIwGPAXEyuM2	\N	davidcastillo2803@gmail.com	Jajanken 28	cliente	4	\N	t	2026-11-02 20:09:41.772214
7	NwzDSRvQSQarfroRN77zQTTnXZg2	\N	chepetripscr@gmail.com	Web	cliente	6	\N	t	2026-11-03 00:40:58.379354
6	PXHPhQf4e3WhR8lIurM9hPsBkA02	\N	davicito77728@gmail.com	Dav_cr28	empleado	5	5	t	2026-11-03 00:39:59.456153
8	\N	$2b$12$xFt0Fe/K5.cedIwgv.XCQOfWGpbckDQxSTjN0agpU0aNeAld5cZNi	davidcm2803@gmail.comasdasdasdasa	asdasdas	empleado	\N	6	f	2026-11-10 22:25:10.980823
9	\N	$2b$12$i.cjMWWf2Ylck.t6V7WtYuwhvnNqCPb1qxNg/M/2wIoAvtsLnQe8.	test123@gmail.com	string	cliente	8	\N	t	2026-12-08 22:13:10.360304
\.


--
-- Data for Name: venta; Type: TABLE DATA; Schema: public; Owner: pharma_user
--

COPY public.venta (id_venta, fecha, id_sucursal, id_empleado, id_cliente, total, tipo, estado, metodo_pago, tarjeta_ultimos_4) FROM stdin;
1	2026-09-01 10:15:00	1	1	1	4800.00	mostrador	pagada	efectivo	\N
2	2026-09-05 14:30:00	1	2	2	3500.00	mostrador	pagada	tarjeta	4242
3	2026-09-10 09:00:00	2	\N	3	5600.00	online	retirada	tarjeta	4242
4	2026-09-12 16:45:00	3	4	1	3100.00	mostrador	pagada	efectivo	\N
5	2026-11-02 20:10:25.673047	1	\N	4	1500.00	online	pendiente	pago_en_sucursal	\N
6	2026-11-03 00:46:06.713096	2	\N	6	13500.00	online	pendiente	pago_en_sucursal	\N
7	2026-11-04 03:19:01.709409	2	\N	7	105000.00	mostrador	pagada	efectivo	\N
8	2026-11-09 23:40:01.671954	2	\N	6	150000.00	online	pendiente	pago_en_sucursal	\N
9	2026-11-11 03:06:08.652115	1	\N	6	7600.00	online	pendiente	pago_en_sucursal	\N
10	2026-11-17 00:58:03.624417	1	\N	7	8000.00	mostrador	pagada	efectivo	\N
20	2026-12-08 22:34:46.967057	2	\N	6	4200.00	online	pendiente	pago_en_sucursal	\N
21	2026-12-08 22:49:04.886683	2	\N	6	4200.00	online	pendiente	pago_en_sucursal	\N
\.


--
-- Name: caso_escalado_id_caso_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.caso_escalado_id_caso_seq', 1, true);


--
-- Name: cliente_id_cliente_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.cliente_id_cliente_seq', 8, true);


--
-- Name: compra_id_compra_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.compra_id_compra_seq', 13, true);


--
-- Name: detallecompra_id_detallecompra_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.detallecompra_id_detallecompra_seq', 14, true);


--
-- Name: detalleventa_id_detalleventa_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.detalleventa_id_detalleventa_seq', 23, true);


--
-- Name: documento_id_documento_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.documento_id_documento_seq', 10, true);


--
-- Name: empleado_id_empleado_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.empleado_id_empleado_seq', 6, true);


--
-- Name: inventario_id_inventario_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.inventario_id_inventario_seq', 22, true);


--
-- Name: lote_id_lote_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.lote_id_lote_seq', 98, true);


--
-- Name: movimiento_inventario_id_movimiento_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.movimiento_inventario_id_movimiento_seq', 51, true);


--
-- Name: producto_id_producto_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.producto_id_producto_seq', 21, true);


--
-- Name: proveedor_id_proveedor_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.proveedor_id_proveedor_seq', 13, true);


--
-- Name: receta_id_receta_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.receta_id_receta_seq', 7, true);


--
-- Name: sucursal_id_sucursal_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.sucursal_id_sucursal_seq', 13, true);


--
-- Name: usuario_id_usuario_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.usuario_id_usuario_seq', 9, true);


--
-- Name: venta_id_venta_seq; Type: SEQUENCE SET; Schema: public; Owner: pharma_user
--

SELECT pg_catalog.setval('public.venta_id_venta_seq', 21, true);


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: caso_escalado caso_escalado_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.caso_escalado
    ADD CONSTRAINT caso_escalado_pkey PRIMARY KEY (id_caso);


--
-- Name: cliente cliente_cedula_key; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_cedula_key UNIQUE (cedula);


--
-- Name: cliente cliente_correo_key; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_correo_key UNIQUE (correo);


--
-- Name: cliente cliente_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.cliente
    ADD CONSTRAINT cliente_pkey PRIMARY KEY (id_cliente);


--
-- Name: compra compra_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.compra
    ADD CONSTRAINT compra_pkey PRIMARY KEY (id_compra);


--
-- Name: detallecompra detallecompra_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.detallecompra
    ADD CONSTRAINT detallecompra_pkey PRIMARY KEY (id_detallecompra);


--
-- Name: detalleventa detalleventa_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.detalleventa
    ADD CONSTRAINT detalleventa_pkey PRIMARY KEY (id_detalleventa);


--
-- Name: documento documento_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.documento
    ADD CONSTRAINT documento_pkey PRIMARY KEY (id_documento);


--
-- Name: empleado empleado_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.empleado
    ADD CONSTRAINT empleado_pkey PRIMARY KEY (id_empleado);


--
-- Name: inventario inventario_id_producto_id_sucursal_key; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.inventario
    ADD CONSTRAINT inventario_id_producto_id_sucursal_key UNIQUE (id_producto, id_sucursal);


--
-- Name: inventario inventario_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.inventario
    ADD CONSTRAINT inventario_pkey PRIMARY KEY (id_inventario);


--
-- Name: lote lote_id_producto_id_sucursal_numero_lote_key; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.lote
    ADD CONSTRAINT lote_id_producto_id_sucursal_numero_lote_key UNIQUE (id_producto, id_sucursal, numero_lote);


--
-- Name: lote lote_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.lote
    ADD CONSTRAINT lote_pkey PRIMARY KEY (id_lote);


--
-- Name: movimiento_inventario movimiento_inventario_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.movimiento_inventario
    ADD CONSTRAINT movimiento_inventario_pkey PRIMARY KEY (id_movimiento);


--
-- Name: producto producto_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.producto
    ADD CONSTRAINT producto_pkey PRIMARY KEY (id_producto);


--
-- Name: proveedor proveedor_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.proveedor
    ADD CONSTRAINT proveedor_pkey PRIMARY KEY (id_proveedor);


--
-- Name: receta receta_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.receta
    ADD CONSTRAINT receta_pkey PRIMARY KEY (id_receta);


--
-- Name: sucursal sucursal_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.sucursal
    ADD CONSTRAINT sucursal_pkey PRIMARY KEY (id_sucursal);


--
-- Name: usuario uq_usuario_id_cliente; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT uq_usuario_id_cliente UNIQUE (id_cliente);


--
-- Name: usuario uq_usuario_id_empleado; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT uq_usuario_id_empleado UNIQUE (id_empleado);


--
-- Name: usuario usuario_correo_key; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_correo_key UNIQUE (correo);


--
-- Name: usuario usuario_firebase_uid_key; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_firebase_uid_key UNIQUE (firebase_uid);


--
-- Name: usuario usuario_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_pkey PRIMARY KEY (id_usuario);


--
-- Name: venta venta_pkey; Type: CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.venta
    ADD CONSTRAINT venta_pkey PRIMARY KEY (id_venta);


--
-- Name: idx_caso_estado; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_caso_estado ON public.caso_escalado USING btree (estado);


--
-- Name: idx_caso_usuario; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_caso_usuario ON public.caso_escalado USING btree (id_usuario);


--
-- Name: idx_compra_estado; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_compra_estado ON public.compra USING btree (estado);


--
-- Name: idx_compra_proveedor; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_compra_proveedor ON public.compra USING btree (id_proveedor);


--
-- Name: idx_detallecompra_compra; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_detallecompra_compra ON public.detallecompra USING btree (id_compra);


--
-- Name: idx_detalleventa_producto; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_detalleventa_producto ON public.detalleventa USING btree (id_producto);


--
-- Name: idx_detalleventa_venta; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_detalleventa_venta ON public.detalleventa USING btree (id_venta);


--
-- Name: idx_inventario_producto; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_inventario_producto ON public.inventario USING btree (id_producto);


--
-- Name: idx_inventario_sucursal; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_inventario_sucursal ON public.inventario USING btree (id_sucursal);


--
-- Name: idx_lote_producto; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_lote_producto ON public.lote USING btree (id_producto);


--
-- Name: idx_lote_sucursal_vencimiento; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_lote_sucursal_vencimiento ON public.lote USING btree (id_sucursal, fecha_vencimiento);


--
-- Name: idx_lote_vencimiento; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_lote_vencimiento ON public.lote USING btree (fecha_vencimiento);


--
-- Name: idx_movimiento_fecha; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_movimiento_fecha ON public.movimiento_inventario USING btree (fecha);


--
-- Name: idx_movimiento_producto; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_movimiento_producto ON public.movimiento_inventario USING btree (id_producto, id_sucursal);


--
-- Name: idx_producto_categoria; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_producto_categoria ON public.producto USING btree (categoria);


--
-- Name: idx_producto_nombre; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_producto_nombre ON public.producto USING btree (nombre);


--
-- Name: idx_producto_proveedor; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_producto_proveedor ON public.producto USING btree (id_proveedor);


--
-- Name: idx_receta_cliente; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_receta_cliente ON public.receta USING btree (id_cliente);


--
-- Name: idx_receta_producto; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_receta_producto ON public.receta USING btree (id_producto);


--
-- Name: idx_venta_cliente; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_venta_cliente ON public.venta USING btree (id_cliente);


--
-- Name: idx_venta_fecha; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_venta_fecha ON public.venta USING btree (fecha);


--
-- Name: idx_venta_sucursal; Type: INDEX; Schema: public; Owner: pharma_user
--

CREATE INDEX idx_venta_sucursal ON public.venta USING btree (id_sucursal);


--
-- Name: caso_escalado caso_escalado_id_empleado_atiende_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.caso_escalado
    ADD CONSTRAINT caso_escalado_id_empleado_atiende_fkey FOREIGN KEY (id_empleado_atiende) REFERENCES public.empleado(id_empleado);


--
-- Name: caso_escalado caso_escalado_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.caso_escalado
    ADD CONSTRAINT caso_escalado_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario);


--
-- Name: compra compra_id_proveedor_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.compra
    ADD CONSTRAINT compra_id_proveedor_fkey FOREIGN KEY (id_proveedor) REFERENCES public.proveedor(id_proveedor);


--
-- Name: compra compra_id_sucursal_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.compra
    ADD CONSTRAINT compra_id_sucursal_fkey FOREIGN KEY (id_sucursal) REFERENCES public.sucursal(id_sucursal);


--
-- Name: compra compra_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.compra
    ADD CONSTRAINT compra_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario);


--
-- Name: detallecompra detallecompra_id_compra_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.detallecompra
    ADD CONSTRAINT detallecompra_id_compra_fkey FOREIGN KEY (id_compra) REFERENCES public.compra(id_compra) ON DELETE CASCADE;


--
-- Name: detallecompra detallecompra_id_producto_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.detallecompra
    ADD CONSTRAINT detallecompra_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto);


--
-- Name: detalleventa detalleventa_id_producto_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.detalleventa
    ADD CONSTRAINT detalleventa_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto);


--
-- Name: detalleventa detalleventa_id_venta_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.detalleventa
    ADD CONSTRAINT detalleventa_id_venta_fkey FOREIGN KEY (id_venta) REFERENCES public.venta(id_venta) ON DELETE CASCADE;


--
-- Name: documento documento_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.documento
    ADD CONSTRAINT documento_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario);


--
-- Name: empleado empleado_id_sucursal_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.empleado
    ADD CONSTRAINT empleado_id_sucursal_fkey FOREIGN KEY (id_sucursal) REFERENCES public.sucursal(id_sucursal);


--
-- Name: inventario inventario_id_producto_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.inventario
    ADD CONSTRAINT inventario_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto);


--
-- Name: inventario inventario_id_sucursal_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.inventario
    ADD CONSTRAINT inventario_id_sucursal_fkey FOREIGN KEY (id_sucursal) REFERENCES public.sucursal(id_sucursal);


--
-- Name: lote lote_id_compra_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.lote
    ADD CONSTRAINT lote_id_compra_fkey FOREIGN KEY (id_compra) REFERENCES public.compra(id_compra);


--
-- Name: lote lote_id_producto_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.lote
    ADD CONSTRAINT lote_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto);


--
-- Name: lote lote_id_sucursal_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.lote
    ADD CONSTRAINT lote_id_sucursal_fkey FOREIGN KEY (id_sucursal) REFERENCES public.sucursal(id_sucursal);


--
-- Name: movimiento_inventario movimiento_inventario_id_compra_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.movimiento_inventario
    ADD CONSTRAINT movimiento_inventario_id_compra_fkey FOREIGN KEY (id_compra) REFERENCES public.compra(id_compra);


--
-- Name: movimiento_inventario movimiento_inventario_id_lote_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.movimiento_inventario
    ADD CONSTRAINT movimiento_inventario_id_lote_fkey FOREIGN KEY (id_lote) REFERENCES public.lote(id_lote);


--
-- Name: movimiento_inventario movimiento_inventario_id_producto_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.movimiento_inventario
    ADD CONSTRAINT movimiento_inventario_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto);


--
-- Name: movimiento_inventario movimiento_inventario_id_sucursal_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.movimiento_inventario
    ADD CONSTRAINT movimiento_inventario_id_sucursal_fkey FOREIGN KEY (id_sucursal) REFERENCES public.sucursal(id_sucursal);


--
-- Name: movimiento_inventario movimiento_inventario_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.movimiento_inventario
    ADD CONSTRAINT movimiento_inventario_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario);


--
-- Name: movimiento_inventario movimiento_inventario_id_venta_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.movimiento_inventario
    ADD CONSTRAINT movimiento_inventario_id_venta_fkey FOREIGN KEY (id_venta) REFERENCES public.venta(id_venta);


--
-- Name: producto producto_id_proveedor_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.producto
    ADD CONSTRAINT producto_id_proveedor_fkey FOREIGN KEY (id_proveedor) REFERENCES public.proveedor(id_proveedor);


--
-- Name: receta receta_id_cliente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.receta
    ADD CONSTRAINT receta_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente);


--
-- Name: receta receta_id_producto_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.receta
    ADD CONSTRAINT receta_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.producto(id_producto);


--
-- Name: receta receta_id_venta_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.receta
    ADD CONSTRAINT receta_id_venta_fkey FOREIGN KEY (id_venta) REFERENCES public.venta(id_venta);


--
-- Name: usuario usuario_id_cliente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente);


--
-- Name: usuario usuario_id_empleado_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_id_empleado_fkey FOREIGN KEY (id_empleado) REFERENCES public.empleado(id_empleado);


--
-- Name: venta venta_id_cliente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.venta
    ADD CONSTRAINT venta_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.cliente(id_cliente);


--
-- Name: venta venta_id_empleado_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.venta
    ADD CONSTRAINT venta_id_empleado_fkey FOREIGN KEY (id_empleado) REFERENCES public.empleado(id_empleado);


--
-- Name: venta venta_id_sucursal_fkey; Type: FK CONSTRAINT; Schema: public; Owner: pharma_user
--

ALTER TABLE ONLY public.venta
    ADD CONSTRAINT venta_id_sucursal_fkey FOREIGN KEY (id_sucursal) REFERENCES public.sucursal(id_sucursal);


--
-- PostgreSQL database dump complete
--

\unrestrict GvqM9DJMDRGboBIIGFtlsYfOp9MAznghZPXlbr3U5q8bnEx0hSwjjxNosVdiySh

