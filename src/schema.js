export const schema = {
  title: "My Survey",
  model: {
    instance: {
      id: "mysurvey",
      version: "2014083101",
      data: {
        firstname: "",
        lastname: "",
        age: "",
        years_in_job: "",
        years_in_job1: "",
        full_info: "",
        meta: {
          instanceID: "",
          instanceName: "",
        },
      },
    },
    /**
    path (XForm-like path /data/firstname)

    type

    required

    calculate (JS function) this value is readonly. must return a promise

    preload (JS function)

    relevant (JS function)

    constraint (JS function)

    dependsOn (array of paths, to avoid expression parsing)
     */
    binds: [
      {
        path: "/data/firstname",
        type: "string",
        required: true,
      },
      {
        path: "/data/lastname",
        type: "string",
        dependsOn: ["/data/firstname"],
        calculate: async (firstname) => {
          await mockTimeout(3000);
          return firstname + " //";
        },
      },
      {
        path: "/data/age",
        type: "integer",
        required: true,
      },
      {
        path: "/data/years_in_job",
        type: "integer",
        dependsOn: ["/data/age"],
        constraint: (val, age) => {
          return val < 105
            ? { error: false }
            : { error: true, message: "Value must be less than 105" };
        },
        calculate: async (age) => {
          await mockTimeout(3000);
          return 40 + age
        },
      },
      {
        path: "/data/years_in_job1",
        type: "integer",
        dependsOn: ["/data/age", "/data/years_in_job"],
        constraint: (val, age, years_in_job) => {
          return val < 105
            ? { error: false }
            : { error: true, message: "Value must be less than 205" };
        },
        calculate: async (age,years_in_job) => {
          await mockTimeout(3000);
          return age + years_in_job;
        },
      },
      {
        path: "/data/full_info",
        type: "integer",
        dependsOn: ["/data/firstname", "/data/years_in_job"],
        calculate: async (name,years_in_job) => {
          await mockTimeout(3000);
          return name + '->' + years_in_job;
        },
      },
      {
        path: "/data/meta/instanceID",
        preload: "uid",
        type: "string",
      },
      {
        path: "/data/meta/instanceName",
        readonly: true,
        type: "string",
      },
    ],
  },
  controls: [
    {
      type: "input",
      ref: "/data/firstname",
      label: "What is your first name?",
    },
    {
      type: "input",
      ref: "/data/lastname",
      label: "What is your last name?",
    },
    {
      type: "input",
      ref: "/data/age",
      label: "What is your age?",
    },
  ],
};

const mockTimeout = async (time) => {
  return new Promise((res) => {
    setTimeout(res, Math.random() * 3000 + 3000);
  })
}
