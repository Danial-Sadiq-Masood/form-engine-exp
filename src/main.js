import { schema } from "./schema";
import Graph from "graphology";
import { topologicalSort } from "graphology-dag";

const ValidationFlags = {
  VALID: 0,
  INVALID: 1,
  SKIPPED: 2,
  PENDING: 3,
};

class FormEngine {
  instance;
  schema;
  graph;
  runNumber;
  formPromiseValues;
  constructor(schema) {
    this.schema = schema;
    this.instance = {};

    this.schema.model.binds.forEach((d) => {
      this.instance[d.path] = {
        isValid: ValidationFlags.PENDING,
        val: undefined,
      };
    });

    this.graph = new FormGraph(this.schema.model.binds);

    this.runNumber = 0;

    //invariant : must containe latest promise that resolves to the value of a question
    this.formPromiseValues = {};

    Object.entries(this.instance).forEach(([k, v]) => {
      this.formPromiseValues[k] = {
        promise: Promise.resolve(v.val),
        version: 0,
      };
    });
  }

  async updateValue(path, value) {
    //this.setValue(path, {isValid : ValidationFlags.PENDING, val: value});
    const order = this.graph.topologicalSort();
    const status = await this.evaluate(order, path, value);

    //status.then(d => console.log(d));

    return status;
  }

  setValue(path, value) {
    this.instance[path] = value;
  }

  /*
    return status of all form questions reachable from the current question
  */
  async evaluate(order, startingPath, newValue) {

    const formPromiseValues = this.formPromiseValues;

    formPromiseValues[startingPath] = {
      promise: Promise.resolve(newValue),
      version: formPromiseValues[startingPath].version + 1,
    };

    console.log(formPromiseValues, "fp vals");

    const status = {};

    const nodesToUpdate = [
      startingPath,
      ...this.getAffectedNodes(order, startingPath),
    ];

    const promises = [];

    for (const path of nodesToUpdate) {
      
      const binding = this.getBinding(path);
      //invariant : every node that this node depends on has latest promise of this run
      const dependsOnPromises = binding.dependsOn
        ? binding.dependsOn.map((d) => ({...formPromiseValues[d], path : d}))
        : [];

      const resolvedDependencies = await Promise.all(
        dependsOnPromises.map((d) => d.promise)
      );

      //check if all dependencies are latest
      const allDependenciesLatest = dependsOnPromises.every(
        (d) => d.version === this.formPromiseValues[d.path].version
      );

      if (!allDependenciesLatest) {
        console.log("all dependencies not latest");
        continue;
      }

      const allDependenciesPresent = resolvedDependencies.every(
        (d) => d !== undefined
      );

      console.log(allDependenciesPresent, path);

      if (!allDependenciesPresent) {
        //behavior needs to be clearer here
        status[path] = {
          valid: ValidationFlags.SKIPPED,
          val: this.instance[path].val,
        };
        continue;
      }

      
      if (binding.calculate) {
        formPromiseValues[path].promise = binding.calculate(
          ...resolvedDependencies
        );
      }

      formPromiseValues[path].version++;
      const currentVersion = formPromiseValues[path].version;
      let val = await formPromiseValues[path].promise;

      //turn this into an assertion
      if (currentVersion !== formPromiseValues[path].version) {
        console.log("Replaced with newer value");
        continue;
      }else{
        console.log(`latest value of ${path} is ${val}`)
      }

      let validationRes = { error: false };

      if (binding.required && val == undefined) {
        console.log("checking required for ", path);
        validationRes = { error: true, message: "Required Value" };
      }

      if (
        !validationRes.error &&
        binding.constraint &&
        allDependenciesPresent
      ) {
        console.log("checking validity for ", path);
        validationRes = binding.constraint(val, ...resolvedDependencies);
      }

      let fieldStatus = validationRes.error
        ? {
            valid: ValidationFlags.INVALID,
            val: undefined,
            errorMessage: validationRes.message,
          }
        : { valid: ValidationFlags.VALID, val: val };

      status[path] = fieldStatus;
    }

    return status;
  }

  getAffectedNodes(order, startingPath) {
    const relevantOrderedList = order.slice(
      order.indexOf(startingPath),
      order.length
    );

    return relevantOrderedList.reduce(
      (acc, d) => {
        const binding = this.getBinding(d);

        let isDependant = binding.dependsOn;

        if (isDependant) {
          isDependant = binding.dependsOn.some((dep) => acc.dependencies[dep]);
        }

        if (isDependant) {
          acc.list.push(d);
          acc.dependencies[d] = true;
        }
        return acc;
      },
      { list: [], dependencies: { [startingPath]: true } }
    ).list;
  }

  getValue(path) {
    return this.instance[path];
  }

  getBinding(path) {
    return this.schema.model.binds.find((b) => b.path === path);
  }
}

class FormGraph {
  constructor(binds) {
    this.binds = binds;

    this.graph = new Graph({ multi: false, type: "directed" });

    binds.forEach((b) => {
      this.graph.addNode(b.path);
    });

    binds.forEach((b) => {
      if (b.dependsOn) {
        b.dependsOn.forEach((d) => {
          this.graph.addEdge(d, b.path);
        });
      }
    });
  }

  topologicalSort() {
    return topologicalSort(this.graph);
  }
}

const formModel = new FormEngine(schema);

window.formModel = formModel;

console.log(formModel);

console.log("123");
